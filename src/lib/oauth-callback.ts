import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { OAUTH_FLOW_COOKIE, oauthCookieDomain, safeNextPath } from "@/lib/oauth";

type PendingCookie = { name: string; value: string; options: CookieOptions };

function cookieValue(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  const part = header
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));
  if (!part) return null;
  try {
    return decodeURIComponent(part.slice(name.length + 1));
  } catch {
    return null;
  }
}

function clearFlowCookie(response: NextResponse, hostname: string) {
  response.cookies.set({
    name: OAUTH_FLOW_COOKIE,
    value: "",
    maxAge: 0,
    path: "/",
    domain: oauthCookieDomain(hostname),
    secure: hostname !== "localhost" && hostname !== "127.0.0.1",
    sameSite: "lax",
  });
}

function loginError(origin: string, hostname: string, reason: string, detail?: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", "auth");
  url.searchParams.set("reason", reason);
  if (detail) url.searchParams.set("detail", detail.slice(0, 120));
  const response = NextResponse.redirect(url);
  clearFlowCookie(response, hostname);
  return response;
}

function errorDetail(error: unknown): string {
  if (!error || typeof error !== "object") return "unknown";
  const record = error as Record<string, unknown>;
  for (const key of ["error_description", "error_code", "error", "msg", "message", "code"]) {
    const value = record[key];
    if (typeof value === "string" && value) return value;
  }
  return "unknown";
}

function applyCookies(response: NextResponse, cookies: PendingCookie[], domain: string | undefined) {
  for (const cookie of cookies) {
    response.cookies.set(cookie.name, cookie.value, domain ? { ...cookie.options, domain } : cookie.options);
  }
}

export async function handleOAuthCallback(request: Request) {
  const url = new URL(request.url);
  const hostname = url.hostname;
  const providerError = url.searchParams.get("error");
  if (providerError) return loginError(url.origin, hostname, "provider", providerError);

  const code = url.searchParams.get("code");
  if (!code) return loginError(url.origin, hostname, "missing_code");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const domain = oauthCookieDomain(hostname);
  const pendingCookies: PendingCookie[] = [];
  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.headers.get("cookie")?.split(";").map((part) => {
          const [name, ...rest] = part.trim().split("=");
          return { name, value: rest.join("=") };
        }) ?? [];
      },
      setAll(cookiesToSet: PendingCookie[]) {
        pendingCookies.push(...cookiesToSet);
      },
    },
  });

  const segments = url.pathname.split("/").filter(Boolean);
  const flowFromPath = segments[0] === "auth" && segments[1] === "callback" ? segments[2] : null;
  const flowId = flowFromPath ?? url.searchParams.get("flow") ?? cookieValue(request, OAUTH_FLOW_COOKIE);

  if (!flowId) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return loginError(url.origin, hostname, "flow_missing", errorDetail(error));
    const response = NextResponse.redirect(new URL(safeNextPath(url.searchParams.get("next")), url.origin));
    applyCookies(response, pendingCookies, domain);
    clearFlowCookie(response, hostname);
    return response;
  }

  let flowResponse: Response;
  try {
    flowResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/consume_oauth_flow`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ _flow_id: flowId }),
      cache: "no-store",
    });
  } catch {
    return loginError(url.origin, hostname, "exchange", "flow_lookup_failed");
  }

  const flowData = await flowResponse.json().catch(() => null) as
    | { verifier?: string; next_path?: string | null }[]
    | { verifier?: string; next_path?: string | null }
    | null;
  const flow = Array.isArray(flowData) ? flowData[0] : flowData;
  if (!flowResponse.ok || !flow?.verifier) {
    return loginError(url.origin, hostname, "session", "flow_invalid_or_expired");
  }

  let tokenResponse: Response;
  try {
    tokenResponse = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ auth_code: code, code_verifier: flow.verifier }),
      cache: "no-store",
    });
  } catch {
    return loginError(url.origin, hostname, "exchange", "token_request_failed");
  }

  const payload = await tokenResponse.json().catch(() => null) as
    | { access_token?: string; refresh_token?: string }
    | { error?: unknown; error_description?: unknown; msg?: unknown }
    | null;

  if (!tokenResponse.ok || !payload || !("access_token" in payload) || !payload.access_token || !payload.refresh_token) {
    const detail = errorDetail(payload);
    const reason = /verifier|flow_state|pkce/i.test(detail) ? "session" : "exchange";
    return loginError(url.origin, hostname, reason, detail);
  }

  const { error } = await supabase.auth.setSession({
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
  });
  if (error) return loginError(url.origin, hostname, "session", errorDetail(error));

  const response = NextResponse.redirect(new URL(safeNextPath(flow.next_path), url.origin));
  applyCookies(response, pendingCookies, domain);
  clearFlowCookie(response, hostname);
  return response;
}
