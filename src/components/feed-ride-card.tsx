import Link from "next/link";
import { FeedRouteMap } from "@/components/feed-route-map";
import type { RouteVariant } from "@/components/route-map-artwork";
import type { Ride } from "@/lib/rides";
import { publicRouteMapUrl } from "@/lib/rides-server";
import { routeMapMatchesPlaces } from "@/lib/route-map-key";
import { formatRewardLabel } from "@/lib/reward";

function formatDay(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" });
}

function timing(ride: Ride): string {
  const day = ride.type === "personen" ? formatDay(ride.scheduledAt) : formatDay(ride.deadline);
  const when = ride.type === "personen"
    ? day
      ? `Op ${day}`
      : "Datum flexibel"
    : day
      ? `Ophalen voor ${day}`
      : "Datum flexibel";
  return [when, ride.contactName ? `geplaatst door ${ride.contactName}` : null].filter(Boolean).join(" · ");
}

function reward(value: number | null): string {
  return formatRewardLabel(value);
}

export function FeedRideCard({ ride, userId }: { ride: Ride; userId: string }) {
  const isPlaced = ride.createdBy === userId;
  const isAccepted = ride.claimedBy === userId;
  const kind = ride.type === "goederen" ? "Spullen meenemen" : "Personen rijden";
  const variant: RouteVariant = ride.type === "personen" ? "second" : "first";
  const mapIsCurrent = routeMapMatchesPlaces(ride.routeMapPath, ride.origin, ride.destination);

  return (
    <Link
      className={`ride-preview-card${ride.isUrgent ? " ride-preview-card-urgent" : ""}`}
      href={`/rides/${ride.id}`}
      aria-label={`${kind}: ${ride.title}, van ${ride.origin} naar ${ride.destination}${ride.isExample ? " (testritje)" : ""}`}
    >
      <div className="ride-preview-card-image">
        <FeedRouteMap
          imageUrl={mapIsCurrent && ride.routeMapPath ? publicRouteMapUrl(ride.routeMapPath) : null}
          from={ride.origin}
          to={ride.destination}
          variant={variant}
        />
        {ride.isExample && <span className="example-ribbon example-ribbon-card" aria-hidden="true">Testritje</span>}
        {ride.isUrgent && <span className="ride-preview-urgent">Spoed</span>}
      </div>
      <div className="ride-preview-card-body">
        <div className="feed-ride-flags">
          {ride.isExample && <span className="example-badge">Testritje</span>}
          {ride.status !== "open" && (
            <span className={`feed-ride-accepted${ride.status === "completed" ? " feed-ride-completed" : ""}`}>
              {ride.status === "completed" ? "Afgerond" : "Geaccepteerd"}
            </span>
          )}
          {isPlaced && <span className="ride-owned-badge">Jouw ritje</span>}
          {isAccepted && ride.status === "claimed" && <span className="ride-owned-badge ride-owned-ride">Door jou geaccepteerd</span>}
        </div>
        <span className="ride-preview-kind-body">{kind}</span>
        <p className="ride-preview-route">{ride.origin}<span aria-hidden="true">→</span>{ride.destination}</p>
        <h2>{ride.title}</h2>
        <p className="ride-preview-timing">{timing(ride)}</p>
        <div className="ride-preview-card-footer">
          <span className="ride-preview-reward">{reward(ride.reward)}<small>vergoeding</small></span>
          <span className="ride-preview-arrow">Bekijk rit <b aria-hidden="true">→</b></span>
        </div>
      </div>
    </Link>
  );
}
