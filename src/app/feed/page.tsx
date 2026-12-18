import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireSiteAccess } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import { matchesLocation } from "@/lib/rides";
import { loadPublicRides } from "@/lib/rides-server";
import { FeedRideCard } from "@/components/feed-ride-card";

export const metadata: Metadata = { title: "Overzicht · Ritjes.com" };

type FeedFilter = "all" | "spullen" | "personen" | "placed" | "accepted";

type SearchParams = Promise<{
  from?: string | string[];
  to?: string | string[];
  q?: string | string[];
  confirmed?: string | string[];
  filter?: string | string[];
  page?: string | string[];
}>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function feedHref(filter: FeedFilter, from: string, to: string): string {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (filter !== "all") params.set("filter", filter);
  const value = params.toString();
  return value ? `/feed?${value}` : "/feed";
}

function feedPageHref(page: number, filter: FeedFilter, from: string, to: string): string {
  const value = feedHref(filter, from, to);
  const params = new URLSearchParams(value.split("?")[1] ?? "");
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/feed?${query}` : "/feed";
}

export default async function FeedPage({ searchParams }: { searchParams: SearchParams }) {
  const access = await requireSiteAccess("/feed");
  const supabase = await createClient();
  const params = await searchParams;
  const { data: blockedRows } = await supabase.rpc("get_blocked_user_ids");
  const blocked = new Set((blockedRows ?? []).map((row: { user_id: string }) => row.user_id));
  const { data: rideAlertData } = await supabase
    .from("ride_alerts")
    .select("enabled")
    .eq("user_id", access.userId)
    .maybeSingle();
  const rideAlertsEnabled = Boolean((rideAlertData as { enabled?: boolean } | null)?.enabled);
  const from = first(params.from).trim();
  const to = first(params.to).trim();
  const query = first(params.q).trim();
  const confirmed = first(params.confirmed) === "1";
  const rawFilter = first(params.filter);
  const filter: FeedFilter =
    rawFilter === "spullen" || rawFilter === "personen" || rawFilter === "placed" || rawFilter === "accepted"
      ? rawFilter
      : "all";

  const statusRank = (status: string) => (status === "open" ? 0 : status === "claimed" ? 1 : 2);
  const allRides = (await loadPublicRides({ supabase, userId: access.userId, includeOwnership: true }))
    .filter((ride) => !ride.createdBy || !blocked.has(ride.createdBy))
    .sort((a, b) => {
      const urgentOrder = Number(Boolean(b.isUrgent)) - Number(Boolean(a.isUrgent));
      if (urgentOrder !== 0) return urgentOrder;
      const statusOrder = statusRank(a.status) - statusRank(b.status);
      if (statusOrder !== 0) return statusOrder;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const publicRides = allRides.filter((ride) => ride.status === "open");
  const placedRides = allRides.filter((ride) => ride.createdBy === access.userId);
  const acceptedRides = allRides.filter((ride) => ride.claimedBy === access.userId);

  const placedCount = placedRides.length;
  const acceptedCount = acceptedRides.length;
  const goodsCount = publicRides.filter((ride) => ride.type === "goederen").length;
  const peopleCount = publicRides.filter((ride) => ride.type === "personen").length;

  const baseRides =
    filter === "placed" ? placedRides : filter === "accepted" ? acceptedRides : publicRides;
  const rides = baseRides.filter((ride) => {
    if (from && !normalize(ride.origin).includes(normalize(from))) return false;
    if (to && !normalize(ride.destination).includes(normalize(to))) return false;
    if (!from && !to && query && !matchesLocation(ride, query)) return false;
    if (filter === "spullen") return ride.type === "goederen";
    if (filter === "personen") return ride.type === "personen";
    return true;
  });

  const filters: Array<{ key: FeedFilter; label: string; count: number }> = [
    { key: "all", label: "Alle ritjes", count: publicRides.length },
    { key: "spullen", label: "Spullen", count: goodsCount },
    { key: "personen", label: "Personen", count: peopleCount },
    { key: "placed", label: "Mijn plaatsingen", count: placedCount },
  ];
  if (filter === "accepted") {
    filters.push({ key: "accepted", label: "Mijn ritten", count: acceptedCount });
  }

  const PAGE_SIZE = 9;
  const pageCount = Math.max(1, Math.ceil(rides.length / PAGE_SIZE));
  const requestedPage = Math.max(1, Number(first(params.page)) || 1);
  const currentPage = Math.min(requestedPage, pageCount);
  const pageRides = rides.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <main className="ride-preview-page feed-page">
      <header className="ride-preview-feedhead">
        <h1 className="ride-preview-feed-title">
          <Link href="/" aria-label="Ritjes.com">
            <Image src="/Ritjes_logo.jpeg" alt="" width={220} height={140} priority />
            <span>Overzicht</span>
          </Link>
        </h1>
        <nav className="ride-preview-feed-actions" aria-label="Feed-acties">
          <Link href="/requests/new" className="ride-preview-primary">Nieuw verzoek</Link>
          <Link
            href="/account#meldingen"
            className={`ride-preview-alert${rideAlertsEnabled ? " is-on" : ""}`}
            aria-label={
              rideAlertsEnabled
                ? "Buurtmeldingen staan aan. Instellingen openen."
                : "Buurtmeldingen staan uit. Instellingen openen."
            }
          >
            <span className="ride-preview-alert-dot" aria-hidden="true" />
            Buurtmeldingen
          </Link>
          <Link href="/account" className="ride-preview-account">Account</Link>
        </nav>
      </header>

      {confirmed && <p className="rides-note" role="status">Je e-mailadres is bevestigd. Je bent nu ingelogd op dit apparaat.</p>}

      <section className="ride-preview-results" id="ritjes">
        <div className="ride-preview-feed-toolbar">
          <div className="ride-preview-filters" aria-label="Filter ritjes">
            {filters.map((item) => (
              <Link
                key={item.key}
                href={feedHref(item.key, from, to)}
                className={filter === item.key ? "active" : ""}
              >
                {item.label} <span>{item.count}</span>
              </Link>
            ))}
          </div>

          <form className="ride-preview-feed-search" action="/feed" method="get" role="search">
            {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
            <label>
              <span>Vertrek</span>
              <input type="text" name="from" defaultValue={from} placeholder="Bijv. Baambrugge" aria-label="Vertrek" />
            </label>
            <span className="ride-preview-feed-search-arrow" aria-hidden="true">→</span>
            <label>
              <span>Aankomst</span>
              <input type="text" name="to" defaultValue={to} placeholder="Bijv. Utrecht" aria-label="Aankomst" />
            </label>
            <button type="submit">Zoek</button>
          </form>
        </div>

        <div className="ride-preview-feed-meta">
          <span>
            {rides.length} {rides.length === 1 ? "ritje" : "ritjes"} gevonden
            {rides.some((ride) => ride.isUrgent) ? <em> · spoedverzoeken staan bovenaan</em> : null}
          </span>
          <span className="ride-preview-sort">Nieuwste eerst</span>
        </div>

        {pageRides.length ? (
          <div className="ride-preview-grid">
            {pageRides.map((ride) => (
              <FeedRideCard key={ride.id} ride={ride} userId={access.userId} />
            ))}
          </div>
        ) : (
          <p className="ride-empty">
            {from || to
              ? `Geen ritjes gevonden van ${from || "elke locatie"} naar ${to || "elke locatie"}.`
              : filter === "placed"
                ? "Je hebt nog geen ritjes geplaatst."
                : filter === "accepted"
                  ? "Je hebt nog geen ritjes geaccepteerd."
                  : "Er zijn nog geen ritjes gevonden."}
          </p>
        )}

        {pageCount > 1 && (
          <nav className="feed-pagination" aria-label="Paginering">
            {currentPage > 1 ? (
              <Link href={feedPageHref(currentPage - 1, filter, from, to)}>← Vorige</Link>
            ) : <span className="is-disabled">← Vorige</span>}
            <span>Pagina {currentPage} van {pageCount}</span>
            {currentPage < pageCount ? (
              <Link href={feedPageHref(currentPage + 1, filter, from, to)}>Volgende →</Link>
            ) : <span className="is-disabled">Volgende →</span>}
          </nav>
        )}
      </section>
    </main>
  );
}
