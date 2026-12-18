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

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ride } = await loadRide(id);
  const title = truncate(ride?.title ?? "Ritje", 60);
  const route = ride ? truncate(`${ride.origin} → ${ride.destination}`, 64) : "Ritjes.com";
  const status = ride ? (ride.status === "open" ? "Open" : "Ingevuld") : "";
  const photoUrl = ride?.photoPath ? publicPhotoUrl(ride.photoPath) : null;
  const logo = await brandLogoDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#f6f9fb",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: photoUrl ? "60%" : "100%",
            height: "100%",
            padding: "64px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <div style={{ display: "flex", fontSize: 28, fontWeight: 700, letterSpacing: "4px", color: "#1f5d80" }}>
                VERVOER-VERZOEK
              </div>
              {ride?.isExample ? (
                <div
                  style={{
                    display: "flex",
                    fontSize: 24,
                    fontWeight: 800,
                    letterSpacing: "2px",
                    color: "#8a5a23",
                    background: "#f4efe6",
                    padding: "6px 16px",
                    borderRadius: "999px",
                  }}
                >
                  TESTRITJE
                </div>
              ) : null}
            </div>
            <div style={{ display: "flex", fontSize: photoUrl ? 54 : 72, fontWeight: 800, color: "#10222f", lineHeight: 1.08 }}>
              {title}
            </div>
            <div style={{ display: "flex", fontSize: photoUrl ? 34 : 44, fontWeight: 600, color: "#184868", lineHeight: 1.2 }}>
              {route}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                alt=""
                width={280}
                height={105}
                style={{ width: 280, height: 105, objectFit: "contain" }}
              />
            ) : (
              <div style={{ display: "flex", fontSize: 30, color: "#5d7180" }}>Ritjes.com</div>
            )}
            {status ? (
              <div
                style={{
                  display: "flex",
                  fontSize: 28,
                  fontWeight: 600,
                  color: "#184868",
                  background: "#e6eff6",
                  padding: "10px 26px",
                  borderRadius: "999px",
                }}
              >
                Status: {status}
              </div>
            ) : null}
          </div>
        </div>
        {photoUrl ? (
          <div style={{ display: "flex", width: "40%", height: "100%" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl}
              alt=""
              width={480}
              height={630}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
        ) : null}
      </div>
    ),
    size,
  );
}
