import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { OAUTH_FLOW_COOKIE, oauthCookieDomain, oauthFingerprint, safeNextPath } from "@/lib/oauth";

async function createFlow(verifier: string, next: string, fingerprint: string): Promise<Response> {
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/create_oauth_flow`;
  const headers = {
    apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
    "Content-Type": "application/json",
  };
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ _verifier: verifier, _next_path: next, _fingerprint: fingerprint }),
    cache: "no-store",
  });
  if (response.status !== 404) return response;
  return fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ _verifier: verifier, _next_path: next }),
    cache: "no-store",
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNextPath(url.searchParams.get("next"));
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const fingerprint = oauthFingerprint(request);

  let flowResponse: Response;
  try {
    flowResponse = await createFlow(verifier, next, fingerprint);
  } catch {
    return NextResponse.redirect(new URL("/login?error=auth&reason=exchange&detail=flow_create_failed", url.origin));
  }

  const rawFlowId = await flowResponse.json().catch(() => null) as unknown;
  const flowId = typeof rawFlowId === "string"
    ? rawFlowId
    : Array.isArray(rawFlowId)
      ? rawFlowId[0]
      : rawFlowId && typeof rawFlowId === "object" && "create_oauth_flow" in rawFlowId
        ? (rawFlowId as { create_oauth_flow?: unknown }).create_oauth_flow
        : null;
  if (!flowResponse.ok || typeof flowId !== "string") {
    return NextResponse.redirect(new URL("/login?error=auth&reason=exchange&detail=flow_create_failed", url.origin));
  }

  const redirectTo = `${url.origin}/auth/callback/${encodeURIComponent(flowId)}`;
  const authorizeUrl = new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/authorize`);
  authorizeUrl.searchParams.set("provider", "google");
  authorizeUrl.searchParams.set("redirect_to", redirectTo);
  authorizeUrl.searchParams.set("code_challenge", challenge);
  authorizeUrl.searchParams.set("code_challenge_method", "s256");

  const hostname = url.hostname;
  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set({
    name: OAUTH_FLOW_COOKIE,
    value: flowId,
    httpOnly: true,
    secure: hostname !== "localhost" && hostname !== "127.0.0.1",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
    domain: oauthCookieDomain(hostname),
  });
  return response;
}