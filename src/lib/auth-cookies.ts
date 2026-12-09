const AUTH_COOKIE_PREFIX = "sb-";

function cookieNames(): string[] {
  return Array.from(
    new Set(
      document.cookie
        .split(";")
        .map((part) => part.split("=")[0]?.trim())
        .filter((name): name is string => Boolean(name?.startsWith(AUTH_COOKIE_PREFIX))),
    ),
  );
}

function expire(name: string, domain?: string) {
  const parts = [`${name}=`, "Max-Age=0", "path=/", "SameSite=Lax"];
  if (domain) parts.push(`domain=${domain}`);
  if (window.location.protocol === "https:") parts.push("Secure");
  document.cookie = parts.join("; ");
}

export function clearStaleAuthCookies() {
  if (typeof document === "undefined") return;
  const names = cookieNames();
  const hostname = window.location.hostname.toLowerCase();
  const isRitjes =
    hostname === "ritjes.com" || hostname === "www.ritjes.com" || hostname.endsWith(".ritjes.com");

  for (const name of names) {
    expire(name);
    if (isRitjes) {
      expire(name, hostname);
      expire(name, ".ritjes.com");
      expire(name, "ritjes.com");
    }
  }
}
