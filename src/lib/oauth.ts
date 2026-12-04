import { createHash } from "crypto";

export const OAUTH_FLOW_COOKIE = "rr_oauth_flow";

export function oauthFingerprint(request: Request): string {
  const ip =
    (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() ||
    request.headers.get("x-nf-client-connection-ip") ||
    request.headers.get("x-real-ip") ||
    "";
  const userAgent = request.headers.get("user-agent") ?? "";
  return createHash("sha256").update(`${ip}|${userAgent}`).digest("hex");
}

export function oauthCookieDomain(hostname: string): string | undefined {
  const host = hostname.toLowerCase();
  return host === "ritjes.com" || host === "www.ritjes.com" || host.endsWith(".ritjes.com") ? ".ritjes.com" : undefined;
}

export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/feed";
  return value;
}
