import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { OAUTH_VERIFIER_COOKIE, oauthCookieDomain, safeNextPath } from "@/lib/oauth";

type PendingCookie = { name: string; value: string; options: CookieOptions };

function clearVerifier(response: NextResponse, hostname: string) {
  const domain = oauthCookieDomain(hostname);
  response.cookies.set({
    name: OAUTH_VERIFIER_COOKIE,
    value: "",
    maxAge: 0,
    path: "/auth/callback",
    domain,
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
  clearVerifier(response, hostname);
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

export async function GET(request: Request) {
  const url = new URL(request.url);
  const hostname = url.hostname;
  const next = safeNextPath(url.searchParams.get("next"));
  const providerError = url.searchParams.get("error");
  if (providerError) return loginError(url.origin, hostname, "provider", providerError);

  const code = url.searchParams.get("code");
  if (!code) return loginError(url.origin, hostname, "missing_code");

  const verifier = request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${OAUTH_VERIFIER_COOKIE}=`))
    ?.slice(OAUTH_VERIFIER_COOKIE.length + 1);
  if (!verifier) return loginError(url.origin, hostname, "session", "verifier_cookie_missing");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  let tokenResponse: Response;
  try {
    tokenResponse = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ auth_code: code, code_verifier: decodeURIComponent(verifier) }),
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
  if (error) {
    return loginError(url.origin, hostname, "session", errorDetail(error));
  }

  const response = NextResponse.redirect(new URL(next, url.origin));
  for (const cookie of pendingCookies) {
    response.cookies.set(cookie.name, cookie.value, domain ? { ...cookie.options, domain } : cookie.options);
  }
  clearVerifier(response, hostname);
  return response;
}
