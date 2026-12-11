import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { RouteMapBackfillButton } from "@/components/route-map-backfill-button";

export const metadata: Metadata = { title: "Beheerhistorie · Ritjes.com" };

export default async function AdminPage() {
  const supabase = await createClient();
  const [authResult, adminResult, eventsResult, statsResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_admin"),
    supabase
      .from("request_events")
      .select("id,event_type,actor_email,request_title,created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.rpc("admin_stats"),
  ]);
  const user = authResult.data.user;
  if (!user) redirect("/login");

  if (!adminResult.data) {
    return (
      <>
        <SiteHeader />
        <main>
          <Link href="/">Terug naar home</Link>
          <h1>Geen toegang</h1>
          <p>Deze pagina is alleen voor beheerders.</p>
        </main>
      </>
    );
  }

  const events = eventsResult.data;
  const stats = (Array.isArray(statsResult.data) ? statsResult.data[0] : statsResult.data) as {
    users?: number;
    open_requests?: number;
    claimed_requests?: number;
    open_reports?: number;
    hidden_requests?: number;
  } | null;

  return (
    <>
      <SiteHeader />
      <main>
        <Link href="/feed">Terug naar overzicht</Link>
        <h1>Beheer</h1>

        {stats && (
          <div className="admin-stats">
            <div><strong>{stats.users ?? 0}</strong><span>Gebruikers</span></div>
            <div><strong>{stats.open_requests ?? 0}</strong><span>Open ritten</span></div>
            <div><strong>{stats.claimed_requests ?? 0}</strong><span>Geaccepteerd</span></div>
            <div><strong>{stats.open_reports ?? 0}</strong><span>Open rapporten</span></div>
            <div><strong>{stats.hidden_requests ?? 0}</strong><span>Verborgen ritten</span></div>
          </div>
        )}

        <nav className="admin-links" aria-label="Beheeronderdelen">
          <Link href="/admin/rapporten">Rapporten</Link>
          <Link href="/admin/ritten">Ritten</Link>
          <Link href="/admin/gebruikers">Gebruikers</Link>
          <Link href="/admin/uitnodigingen">Uitnodigingslinks</Link>
        </nav>

        <RouteMapBackfillButton />
        <h2>Beheerhistorie</h2>
        {events?.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Datum</th>
                <th>Gebeurtenis</th>
                <th>Verzoek</th>
                <th>Gebruiker</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>{new Date(event.created_at as string).toLocaleString("nl-NL")}</td>
                  <td>{({
                    claimed: "Geaccepteerd",
                    released: "Vrijgegeven",
                    edited: "Gewijzigd",
                    completed: "Afgerond",
                    reviewed: "Beoordeeld",
                    pickup_confirmed: "Opgehaald bevestigd",
                    delivery_confirmed: "Afgeleverd bevestigd",
                    offer_proposed: "Tegenvoorstel gedaan",
                    offer_accepted: "Tegenvoorstel geaccepteerd",
                    offer_declined: "Tegenvoorstel geweigerd",
                  } as Record<string, string>)[event.event_type] ?? event.event_type}</td>
                  <td>{event.request_title ?? "—"}</td>
                  <td>{event.actor_email ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Nog geen gebeurtenissen.</p>
        )}
      </main>
    </>
  );
}
