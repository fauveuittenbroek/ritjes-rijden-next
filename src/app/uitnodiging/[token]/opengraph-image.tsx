import { ImageResponse } from "next/og";
import { brandLogoDataUrl } from "@/lib/brand-logo";

export const runtime = "nodejs";
export const alt = "Uitnodiging voor Ritjes.com";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await brandLogoDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#ffffff",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt=""
            width={1080}
            height={402}
            style={{ width: 1080, height: 402, objectFit: "contain" }}
          />
        ) : (
          <div style={{ display: "flex", fontSize: 104, fontWeight: 800, color: "#17364a", fontFamily: "sans-serif" }}>
            Ritjes.com
          </div>
        )}
      </div>
    ),
    size,
  );
}
