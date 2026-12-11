import { createHash } from "node:crypto";

export function routeMapKey(origin: string, destination: string): string {
  const value = `${origin.trim().toLocaleLowerCase("nl-NL")}\n${destination.trim().toLocaleLowerCase("nl-NL")}`;
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

export function routeMapMatchesPlaces(path: string | null | undefined, origin: string, destination: string): boolean {
  if (!path) return false;
  return path.endsWith(`-${routeMapKey(origin, destination)}.webp`);
}
