import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { ConfirmHandshakeButton } from "@/components/confirm-handshake-button";
import { requireSiteAccess } from "@/lib/access";
import { loadRide } from "@/lib/rides-server";

export const metadata: Metadata = { title: "Overdracht bevestigen · Ritjes.com" };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ token?: string | string[] }>;

export default async function ConfirmHandshakePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const query = await searchParams;
  const rawToken = query.token;
  const token = (Array.isArray(rawToken) ? rawToken[0] : rawToken) ?? "";
  await requireSiteAccess(`/rides/${id}/confirm${token ? `?token=${encodeURIComponent(token)}` : ""}`);
  const { ride } = await loadRide(id);
  if (!ride) notFound();

  return (
    <>
      <SiteHeader />
      <main className="ride-detail">
        <Link href={`/rides/${ride.id}`} className="detail-back">← Terug naar het ritje</Link>
        <section className="detail-card handshake-confirm-card">
          <h1>Overdracht bevestigen</h1>
          <p className="detail-route">{ride.origin} → {ride.destination}</p>
          <p className="detail-note">{ride.title}</p>
          {token ? (
            <>
              <p>
                Bevestig dat deze overdracht nu plaatsvindt. Bij ophalen doet de rijder dit; bij afleveren doet de
                plaatser dit. Daarna wordt de volgende stap beschikbaar.
              </p>
              <ConfirmHandshakeButton token={token} requestId={ride.id} />
            </>
          ) : (
            <p className="handshake-error" role="alert">Deze bevestigingslink is onvolledig. Vraag om een nieuwe QR-code.</p>
          )}
        </section>
      </main>
    </>
  );
}
