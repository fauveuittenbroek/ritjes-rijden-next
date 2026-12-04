import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { oauthCookieDomain, safeNextPath } from "@/lib/oauth";

type PendingCookie = { name: string; value: string; options: CookieOptions };

function loginError(origin: string, reason: string, detail?: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", "auth");
  url.searchParams.set("reason", reason);
  if (detail) url.searchParams.set("detail", detail.slice(0, 120));
  return NextResponse.redirect(url);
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

export async function handleOAuthCallback(request: Request) {
  const url = new URL(request.url);
  const hostname = url.hostname;
  const providerError = url.searchParams.get("error");
  if (providerError) return loginError(url.origin, "provider", providerError);

  const code = url.searchParams.get("code");
  if (!code) return loginError(url.origin, "missing_code");

  const segments = url.pathname.split("/").filter(Boolean);
  const flowFromPath = segments[0] === "auth" && segments[1] === "callback" ? segments[2] : null;
  const flowId = flowFromPath ?? url.searchParams.get("flow");
  if (!flowId) return loginError(url.origin, "session", "flow_missing");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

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
    return loginError(url.origin, "exchange", "flow_lookup_failed");
  }

  const flowData = await flowResponse.json().catch(() => null) as
    | { verifier?: string; next_path?: string | null }[]
    | { verifier?: string; next_path?: string | null }
    | null;
  const flow = Array.isArray(flowData) ? flowData[0] : flowData;
  if (!flowResponse.ok || !flow?.verifier) {
    return loginError(url.origin, "session", "flow_invalid_or_expired");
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
    return loginError(url.origin, "exchange", "token_request_failed");
  }

  const payload = await tokenResponse.json().catch(() => null) as
    | { access_token?: string; refresh_token?: string }
    | { error?: unknown; error_description?: unknown; msg?: unknown }
    | null;

  if (!tokenResponse.ok || !payload || !("access_token" in payload) || !payload.access_token || !payload.refresh_token) {
    const detail = errorDetail(payload);
    const reason = /verifier|flow_state|pkce/i.test(detail) ? "session" : "exchange";
    return loginError(url.origin, reason, detail);
  }

  const pendingCookies: PendingCookie[] = [];
  const domain = oauthCookieDomain(hostname);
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

  const { error } = await supabase.auth.setSession({
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
  });
  if (error) return loginError(url.origin, "session", errorDetail(error));

  const response = NextResponse.redirect(new URL(safeNextPath(flow.next_path), url.origin));
  for (const cookie of pendingCookies) {
    response.cookies.set(cookie.name, cookie.value, domain ? { ...cookie.options, domain } : cookie.options);
  }
  return response;
}
