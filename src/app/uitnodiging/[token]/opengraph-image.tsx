import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Uitnodiging voor Ritjes.com";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function logoDataUrl(): string {
  try {
    const file = readFileSync(join(process.cwd(), "public", "Ritjes_logo.jpeg"));
    return `data:image/jpeg;base64,${file.toString("base64")}`;
  } catch {
    return "";
  }
}

export default async function Image() {
  const logo = logoDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "linear-gradient(135deg, #eef3ef 0%, #f6faf8 45%, #e6eff6 100%)",
          fontFamily: "sans-serif",
          padding: "72px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: "640px", gap: "26px" }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, letterSpacing: "4px", color: "#a55a43" }}>
            UITNODIGING
          </div>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 800, color: "#17364a", lineHeight: 1.08 }}>
            Je bent uitgenodigd om mee te testen.
          </div>
          <div style={{ display: "flex", fontSize: 34, color: "#456273", lineHeight: 1.35 }}>
            Lokaal vervoer door mensen onderling. Log in of maak een account en doe mee met jouw groep.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: 320,
            height: 320,
            borderRadius: 28,
            background: "#ffffff",
            boxShadow: "0 20px 60px rgba(23,54,74,0.16)",
            padding: "32px",
          }}
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo}
              alt=""
              width={256}
              height={256}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          ) : null}
        </div>
      </div>
    ),
    size,
  );
}
