"use client";

import { useState } from "react";

function errorMessage(error: string): string {
  if (error === "route_map_not_configured") return "MAPBOX_ACCESS_TOKEN staat nog niet in Netlify.";
  if (error === "route_map_storage_not_configured") return "De Supabase service-role-key ontbreekt in Netlify.";
  if (error === "forbidden") return "Alleen beheerders kunnen dit uitvoeren.";
  return "De routekaartjes konden niet worden verwerkt.";
}

export function RouteMapBackfillButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function generateMissingMaps() {
    if (busy) return;
    setBusy(true);
    setMessage("Routekaartjes worden aangemaakt...");
    let offset = 0;
    let generated = 0;
    let failed = 0;
    let total = 0;

    try {
      while (true) {
        const response = await fetch("/api/admin/route-maps/backfill", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ offset }),
        });
        const data = await response.json().catch(() => ({})) as {
          error?: string;
          generated?: number;
          failed?: number;
          total?: number;
          nextOffset?: number;
          done?: boolean;
        };
        if (!response.ok) {
          setMessage(errorMessage(data.error ?? "unknown"));
          return;
        }
        generated += data.generated ?? 0;
        failed += data.failed ?? 0;
        total = data.total ?? total;
        offset = data.nextOffset ?? offset;
        setMessage(`Bezig: ${Math.min(offset, total)} van ${total} ritjes gecontroleerd...`);
        if (data.done) break;
      }
      setMessage(`${generated} routekaartjes aangemaakt${failed ? `; ${failed} konden niet worden gegenereerd` : ""}.`);
    } catch {
      setMessage("Verbinding mislukt. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-route-map-tool">
      <div>
        <h2>Routekaartjes voor bestaande ritjes</h2>
        <p>Maak eenmalig routeafbeeldingen voor open en recent geaccepteerde ritjes zonder kaartje.</p>
      </div>
      <button type="button" className="button-primary" onClick={generateMissingMaps} disabled={busy}>
        {busy ? "Bezig..." : "Genereer ontbrekende kaartjes"}
      </button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
