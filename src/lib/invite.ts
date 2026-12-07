export const INVITE_COOKIE = "rr_launch_invite";

const INVITE_PATH = /^\/uitnodiging\/([A-Za-z0-9_-]{16,64})\/?$/;

export function inviteTokenFromPath(pathname: string): string | null {
  const match = INVITE_PATH.exec(pathname);
  return match ? match[1] : null;
}

export function inviteTokenFromCookieHeader(header: string | null): string | null {
  if (!header) return null;
  const part = header
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${INVITE_COOKIE}=`));
  if (!part) return null;
  try {
    const value = decodeURIComponent(part.slice(INVITE_COOKIE.length + 1));
    return /^[A-Za-z0-9_-]{16,64}$/.test(value) ? value : null;
  } catch {
    return null;
  }
}
