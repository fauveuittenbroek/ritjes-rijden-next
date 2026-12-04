import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireSiteAccess } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import { matchesLocation } from "@/lib/rides";
import { RideThumb } from "@/components/ride-thumb";
import { isStillVisible, loadPublicRides } from "@/lib/rides-server";

export const metadata: Metadata = { title: "Overzicht · Ritjes.com" };

type FeedFilter = "all" | "placed" | "accepted";

type SearchParams = Promise<{
  q?: string | string[];
  confirmed?: string | string[];
  filter?: string | string[];
}>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function feedHref(filter: FeedFilter, query: string): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (filter !== "all") params.set("filter", filter);
  const value = params.toString();
  return value ? `/feed?${value}` : "/feed";
}

export default async function FeedPage({ searchParams }: { searchParams: SearchParams }) {
  const access = await requireSiteAccess("/feed");
  const supabase = await createClient();
  const params = await searchParams;
  const query = first(params.q).trim();
  const confirmed = first(params.confirmed) === "1";
  const rawFilter = first(params.filter);
  const filter: FeedFilter = rawFilter === "placed" || rawFilter === "accepted" ? rawFilter : "all";

  const allRides = (await loadPublicRides({ supabase, userId: access.userId, includeOwnership: true }))
    .filter(isStillVisible)
    .filter((ride) => matchesLocation(ride, query))
    .sort((a, b) => {
      const statusOrder = Number(a.status !== "open") - Number(b.status !== "open");
      if (statusOrder !== 0) return statusOrder;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const placedCount = allRides.filter((ride) => ride.createdBy === access.userId).length;
  const acceptedCount = allRides.filter((ride) => ride.claimedBy === access.userId).length;
  const rides = allRides.filter((ride) => {
    if (filter === "placed") return ride.createdBy === access.userId;
    if (filter === "accepted") return ride.claimedBy === access.userId;
    return true;
  });

  return (
    <main>
      <header className="rides-head">
        <h1>
          <Link href="/" className="rides-brand">
            <Image src="/Ritjes_logo.jpeg" alt="Ritjes.com" width={240} height={160} className="rides-logo" priority />
            Overzicht
          </Link>
        </h1>
        <nav className="ride-actions">
          <Link href="/requests/new" className="button-primary">Nieuw verzoek</Link>
          <Link href="/account" className="button-secondary">Account</Link>
        </nav>
      </header>
      {confirmed && <p className="rides-note" role="status">Je e-mailadres is bevestigd. Je bent nu ingelogd op dit apparaat.</p>}

      <nav className="feed-filters" aria-label="Filter ritjes">
        <Link href={feedHref("all", query)} className={filter === "all" ? "active" : ""}>
          Alle ritjes <span>{allRides.length}</span>
        </Link>
        <Link href={feedHref("placed", query)} className={filter === "placed" ? "active" : ""}>
          Mijn plaatsingen <span>{placedCount}</span>
        </Link>
        <Link href={feedHref("accepted", query)} className={filter === "accepted" ? "active" : ""}>
          Mijn ritten <span>{acceptedCount}</span>
        </Link>
      </nav>

      <form className="rides-search" action="/feed" method="get" role="search">
        <input type="search" name="q" defaultValue={query} placeholder="Zoek op vertrek- of aankomstlocatie" aria-label="Zoek op locatie" />
        {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
        <button type="submit">Zoek</button>
      </form>

      {rides.length ? (
        <div className="rides-grid">
          {rides.map((ride) => {
            const isPlaced = ride.createdBy === access.userId;
            const isAccepted = ride.claimedBy === access.userId;
            return (
              <Link key={ride.id} href={`/rides/${ride.id}`} className="ride-card">
                <span className="ride-badges">
                  {isPlaced && <span className="ride-owned-badge">Jouw ritje</span>}
                  {isAccepted && <span className="ride-owned-badge ride-owned-ride">Door jou geaccepteerd</span>}
                  {ride.status !== "open" && <span className="ride-status ride-status-claimed">Geaccepteerd</span>}
                </span>
                <RideThumb icon={ride.icon} image={ride.image} title={ride.title} />
                <span className="ride-route">{ride.origin} → {ride.destination}</span>
                <span className="ride-item">{ride.title}</span>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="ride-empty">
          {filter === "placed"
            ? "Je hebt nog geen ritjes geplaatst."
            : filter === "accepted"
              ? "Je hebt nog geen ritjes geaccepteerd."
              : `Geen ritjes gevonden${query ? ` voor “${query}”` : ""}.`}
        </p>
      )}
    </main>
  );
}
