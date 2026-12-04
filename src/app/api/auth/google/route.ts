import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { OAUTH_VERIFIER_COOKIE, oauthCookieDomain, safeNextPath } from "@/lib/oauth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNextPath(url.searchParams.get("next"));
  const redirectTo = `${url.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  const authorizeUrl = new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/authorize`);
  authorizeUrl.searchParams.set("provider", "google");
  authorizeUrl.searchParams.set("redirect_to", redirectTo);
  authorizeUrl.searchParams.set("code_challenge", challenge);
  authorizeUrl.searchParams.set("code_challenge_method", "s256");

  const response = NextResponse.redirect(authorizeUrl);
  const hostname = url.hostname;
  response.cookies.set({
    name: OAUTH_VERIFIER_COOKIE,
    value: verifier,
    httpOnly: true,
    secure: hostname !== "localhost" && hostname !== "127.0.0.1",
    sameSite: "lax",
    path: "/auth/callback",
    maxAge: 600,
    domain: oauthCookieDomain(hostname),
  });
  return response;
}
