import { readFileSync } from "node:fs";
import { join } from "node:path";

const LOGO_FILE = "Ritjes_logo_og_transparent.png";

let cached: string | null = null;

function siteBaseUrl(): string | null {
  const value =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.URL ??
    process.env.DEPLOY_PRIME_URL ??
    process.env.DEPLOY_URL;
  return value ? value.replace(/\/$/, "") : null;
}

export async function brandLogoDataUrl(): Promise<string> {
  if (cached !== null) return cached;

  try {
    const file = readFileSync(join(process.cwd(), "public", LOGO_FILE));
    cached = `data:image/png;base64,${file.toString("base64")}`;
    return cached;
  } catch {
    cached = null;
  }

  const base = siteBaseUrl();
  if (base) {
    try {
      const response = await fetch(`${base}/${LOGO_FILE}`);
      if (response.ok) {
        const buffer = Buffer.from(await response.arrayBuffer());
        cached = `data:image/png;base64,${buffer.toString("base64")}`;
        return cached;
      }
    } catch {
      cached = null;
    }
  }

  cached = "";
  return cached;
}
