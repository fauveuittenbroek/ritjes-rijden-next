export const OAUTH_FLOW_COOKIE = "rr_oauth_flow";

export function oauthCookieDomain(hostname: string): string | undefined {
  const host = hostname.toLowerCase();
  return host === "ritjes.com" || host === "www.ritjes.com" || host.endsWith(".ritjes.com") ? ".ritjes.com" : undefined;
}

export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/feed";
  return value;
}
