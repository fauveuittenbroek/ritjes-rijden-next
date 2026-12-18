import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { loadRide, publicPhotoUrl } from "@/lib/rides-server";
import { brandLogoDataUrl } from "@/lib/brand-logo";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Ritje op Ritjes.com";

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function statusLabel(status: string | undefined): string {
  if (status === "open") return "Open";
  if (status === "claimed") return "Geaccepteerd";
  if (status === "completed") return "Afgerond";
  return "";
}

const ART_DOTS = Array.from({ length: 15 }, (_, index) => {
  const t = (index + 1) / 16;
  const mt = 1 - t;
  const x = mt * mt * mt * 38 + 3 * mt * mt * t * 132 + 3 * mt * t * t * 144 + t * t * t * 292;
  const y = mt * mt * mt * 300 + 3 * mt * mt * t * 290 + 3 * mt * t * t * 166 + t * t * t * 82;
  return { x, y };
});

const FONT_DEFS = [
  [400, "manrope-latin-400-normal.woff"],
  [500, "manrope-latin-500-normal.woff"],
  [700, "manrope-latin-700-normal.woff"],
  [800, "manrope-latin-800-normal.woff"],
] as const;

async function loadFontData(file: string): Promise<ArrayBuffer | null> {
  try {
    const data = readFileSync(join(process.cwd(), "public", "fonts", file));
    return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
  } catch {
    // Netlify's serverless bundle may not include public/; fetch from the deployed site below.
  }
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.URL ??
    process.env.DEPLOY_PRIME_URL ??
    process.env.DEPLOY_URL
  )?.replace(/\/$/, "");
  if (!base) return null;
  try {
    const response = await fetch(`${base}/fonts/${file}`);
    if (!response.ok) return null;
    return await response.arrayBuffer();
  } catch {
    return null;
  }
}

async function loadFonts() {
  const loaded = await Promise.all(
    FONT_DEFS.map(async ([weight, file]) => {
      const data = await loadFontData(file);
      return data ? { name: "Manrope", data, weight, style: "normal" as const } : null;
    }),
  );
  return loaded.filter((font): font is NonNullable<typeof font> => Boolean(font));
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ride } = await loadRide(id);
  const photoUrl = ride?.photoPath ? publicPhotoUrl(ride.photoPath) : null;
  const compact = Boolean(photoUrl);
  const title = truncate(ride?.title ?? "Ritje", compact ? 40 : 58);
  const origin = ride ? truncate(ride.origin, compact ? 22 : 28) : "Ritjes.com";
  const destination = ride ? truncate(ride.destination, compact ? 22 : 28) : "";
  const description = ride?.description?.trim() ? truncate(ride.description.trim(), compact ? 48 : 64) : "";
  const status = statusLabel(ride?.status);
  const logo = await brandLogoDataUrl();
  const fonts = await loadFonts();

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: "#f6f9fb",
          padding: "46px 64px 40px",
          fontFamily: "Manrope",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 84,
            flexShrink: 0,
          }}
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo}
              alt=""
              width={221}
              height={82}
              style={{ width: 221, height: 82, objectFit: "contain" }}
            />
          ) : (
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: "#184868" }}>Ritjes.com</div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {ride?.isExample ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 18px",
                  borderRadius: 999,
                  background: "#f4efe6",
                  color: "#8a5a23",
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: 1.6,
                }}
              >
                TESTRITJE
              </div>
            ) : null}
            {status ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 20px",
                  borderRadius: 999,
                  background: "#e7f3ec",
                  color: "#1c6b42",
                  fontSize: 21,
                  fontWeight: 700,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: 12,
                    height: 12,
                    borderRadius: 999,
                    background: "#3ea56f",
                  }}
                />
                {`Status: ${status}`}
              </div>
            ) : null}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flex: 1,
            gap: 36,
            padding: "12px 0 8px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 15,
              flex: 1,
            }}
          >
            {ride ? (
              <div style={{ display: "flex", fontSize: 23, fontWeight: 800, letterSpacing: 5, color: "#1f5d80" }}>
                VERVOER-VERZOEK
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                marginTop: 4,
                fontSize: compact ? 66 : 92,
                fontWeight: 800,
                letterSpacing: -2,
                lineHeight: 1.02,
                color: "#10222f",
              }}
            >
              {title}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                marginTop: 2,
                fontSize: compact ? 34 : 46,
                fontWeight: 700,
                letterSpacing: -0.5,
                lineHeight: 1.15,
                color: "#184868",
              }}
            >
              <span>{origin}</span>
              {destination ? <span style={{ color: "#2f7d72" }}>→</span> : null}
              {destination ? <span>{destination}</span> : null}
            </div>
            {description ? (
              <div style={{ display: "flex", fontSize: compact ? 24 : 27, fontWeight: 500, color: "#5d7180" }}>
                {description}
              </div>
            ) : null}
          </div>

          {photoUrl ? (
            <div
              style={{
                display: "flex",
                width: 360,
                height: 370,
                flexShrink: 0,
                borderRadius: 30,
                overflow: "hidden",
                boxShadow: "0 20px 40px rgba(16, 34, 47, 0.14)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl}
                alt=""
                width={360}
                height={370}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          ) : ride ? (
            <div
              style={{
                display: "flex",
                position: "relative",
                width: 345,
                height: 360,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  left: 48,
                  top: 56,
                  width: 250,
                  height: 250,
                  borderRadius: 999,
                  background: "#eaf2f6",
                }}
              />
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  left: 94,
                  top: 104,
                  width: 160,
                  height: 160,
                  borderRadius: 999,
                  background: "#e3eef5",
                }}
              />
              {ART_DOTS.map((dot, index) => (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    position: "absolute",
                    left: dot.x - 5,
                    top: dot.y - 5,
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: "#2f7d72",
                  }}
                />
              ))}
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  left: 15,
                  top: 277,
                  width: 46,
                  height: 46,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 999,
                  background: "#1f5d80",
                  border: "6px solid #ffffff",
                  color: "#ffffff",
                  fontSize: 21,
                  fontWeight: 800,
                }}
              >
                A
              </div>
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  left: 269,
                  top: 59,
                  width: 46,
                  height: 46,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 999,
                  background: "#2f7d72",
                  border: "6px solid #ffffff",
                  color: "#ffffff",
                  fontSize: 21,
                  fontWeight: 800,
                }}
              >
                B
              </div>
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
            paddingTop: 20,
            borderTop: "2px solid #e0eaf0",
            color: "#5d7180",
            fontSize: 22,
          }}
        >
          <span>Lokaal vervoer door mensen onderling</span>
          <span style={{ color: "#1f5d80", fontWeight: 800 }}>www.ritjes.com</span>
        </div>
      </div>
    ),
    { ...size, ...(fonts.length ? { fonts } : {}) },
  );
}
