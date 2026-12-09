import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MapPoint, Ride } from "@/lib/rides";
import { createClient } from "@/lib/supabase/server";
import { loadRide, publicPhotoUrl } from "@/lib/rides-server";
import { geocodePlace } from "@/lib/geocode";
import { distanceBetween } from "@/lib/distance";
import { redirectBlockedSignedInUser } from "@/lib/access";
import { AcceptRideButton } from "@/components/accept-ride-button";
import { InlinePriceForm } from "@/components/inline-price-form";
import { EditRequestForm } from "@/components/edit-request-form";
import { DeleteRideButton } from "@/components/delete-ride-button";
import { HandshakePanel } from "@/components/handshake-panel";
import { ReviewForm } from "@/components/review-form";
import { Stars } from "@/components/stars";
import { loadRideCompletion, loadRideReviews } from "@/lib/reviews";
import { loadHandshakeStatus } from "@/lib/handshakes";
import { ReleaseRideButton } from "@/components/release-ride-button";
import { LiveMapLoader } from "@/components/live-map-loader";
import { RideThumb } from "@/components/ride-thumb";
import { SiteHeader } from "@/components/site-header";

type Params = Promise<{ id: string }>;

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const { ride } = await loadRide(id);
  if (!ride) return { title: "Ritje niet gevonden · Ritjes Rijden" };
  const title = `${ride.title} · ${ride.origin} → ${ride.destination}`;
  const image = ride.photoPath
    ? publicPhotoUrl(ride.photoPath)
    : ride.image?.startsWith("/")
      ? ride.image
      : undefined;
  return {
    title,
    description: ride.description ?? `${ride.title} van ${ride.origin} naar ${ride.destination}.`,
    openGraph: {
      title,
      description: ride.description ?? undefined,
      type: "website",
      images: image ? [{ url: image, alt: ride.title }] : undefined,
    },
  };
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return null;
  return capitalize(date.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", year: "numeric" }));
}

function formatDateTime(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const day = capitalize(date.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", year: "numeric" }));
  const time = date.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  return `${day} om ${time}`;
}

function formatReward(reward: number | null): string {
  return reward == null ? "Nog niet opgegeven." : `€ ${reward.toFixed(2).replace(".", ",")}`;
}

async function mapPointsForRide(ride: Ride): Promise<MapPoint[]> {
  const [originPoint, destinationPoint] = await Promise.all([
    ride.originPoint ?? geocodePlace(ride.origin),
    ride.destinationPoint ?? geocodePlace(ride.destination),
  ]);
  const points: MapPoint[] = [];
  if (originPoint) points.push({ role: "origin", label: `Vertrek: ${ride.origin}`, position: originPoint });
  if (destinationPoint) points.push({ role: "destination", label: `Bestemming: ${ride.destination}`, position: destinationPoint });
  return points;
}

async function RideMapSection({ ride }: { ride: Ride }) {
  const mapPoints = await mapPointsForRide(ride);
  const distance = mapPoints.length === 2 ? await distanceBetween(mapPoints[0].position, mapPoints[1].position) : null;
  return (
    <section className="ride-map">
      <h2>Rit live volgen</h2>
      {distance && (
        <p className="ride-distance">
          Afstand: ca. {Math.round(distance.km)} km{distance.mode === "straight" ? " (hemelsbreed)" : " over de weg"}
        </p>
      )}
      {mapPoints.length ? (
        <LiveMapLoader points={mapPoints} />
      ) : (
        <p>De locatie van dit ritje kon niet worden bepaald.</p>
      )}
    </section>
  );
}

export default async function RidePage({ params }: { params: Params }) {
  const { id } = await params;
  await redirectBlockedSignedInUser();
  const { ride, isAuthed } = await loadRide(id);
  if (!ride) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const completion = ride.status === "claimed" ? await loadRideCompletion(ride.id) : null;
  const handshakes = ride.status === "claimed"
    ? await loadHandshakeStatus(ride.id)
    : { pickupConfirmedAt: null, deliveryConfirmedAt: null };
  const reviews = ride.status === "claimed" ? await loadRideReviews(ride.id) : [];
  const myReview = user ? reviews.find((review) => review.reviewerId === user.id) : undefined;

  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  const protocol = headerList.get("x-forwarded-proto") ?? "http";
  const shareText = `Wil iemand ${ride.title} meenemen van ${ride.origin} naar ${ride.destination}? Bekijk op ritjes: ${protocol}://${host}/rides/${ride.id}?v=${Date.now()}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const statusText = ride.status === "open" ? "Open" : completion ? "Afgerond" : "Geaccepteerd";
  const statusClass = ride.status === "open" ? "is-open" : completion ? "is-completed" : "is-claimed";
  const typeLabel = ride.type === "goederen" ? "Spullen" : "Personen";

  return (
    <>
      <SiteHeader />
      <main className="ride-detail">
        <Link href="/feed" className="detail-back">← Alle ritjes</Link>
        <article>
          <header className="detail-hero">
            <RideThumb icon={ride.icon} image={ride.image} title={ride.title} large priority />
            <div className="detail-hero-body">
              <div className="detail-badges">
                <span className={`detail-status ${statusClass}`}>{statusText}</span>
                <span className="detail-type">{typeLabel}</span>
              </div>
              <p className="detail-route">
                <span>{ride.origin}</span>
                <span aria-hidden="true">→</span>
                <span>{ride.destination}</span>
              </p>
              <h1>{ride.title}</h1>
              <div className="detail-chips">
                <span className="detail-chip">
                  <strong>{formatReward(ride.reward)}</strong>
                  <small>vergoeding</small>
                </span>
                {ride.numPeople != null && (
                  <span className="detail-chip">
                    <strong>{ride.numPeople}</strong>
                    <small>personen</small>
                  </span>
                )}
                {ride.type === "personen" && (
                  <span className="detail-chip">
                    <strong>{formatDateTime(ride.scheduledAt) ?? "Nog niet opgegeven"}</strong>
                    <small>datum en tijd</small>
                  </span>
                )}
                {ride.type === "goederen" && (
                  <span className="detail-chip">
                    <strong>{formatDate(ride.deadline) ?? "Geen deadline"}</strong>
                    <small>deadline</small>
                  </span>
                )}
              </div>
              <div className="ride-actions">
                <a className="whatsapp-share" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  Deel via WhatsApp
                </a>
              </div>
            </div>
          </header>

          <div className="detail-layout">
            <div className="detail-main">
              <section className="detail-card">
                <h2>Over deze aanvraag</h2>
                <p className="detail-description">{ride.description || "Er is geen extra omschrijving toegevoegd."}</p>
                <dl className="detail-facts">
                  <div><dt>Vertrek</dt><dd>{ride.origin}</dd></div>
                  <div><dt>Bestemming</dt><dd>{ride.destination}</dd></div>
                  {ride.contactName && <div><dt>Geplaatst door</dt><dd>{ride.contactName}</dd></div>}
                  {ride.type === "personen" && (
                    <div><dt>Datum en tijd</dt><dd>{formatDateTime(ride.scheduledAt) ?? "Nog niet opgegeven."}</dd></div>
                  )}
                  {ride.type === "goederen" && (
                    <div><dt>Deadline</dt><dd>{formatDate(ride.deadline) ?? "Nog niet opgegeven."}</dd></div>
                  )}
                </dl>
              </section>

              <section className="detail-card">
                <h2>Exacte adressen</h2>
                {ride.isCreator || ride.isClaimer ? (
                  <dl className="detail-facts">
                    <div><dt>Ophalen</dt><dd>{ride.pickupAddress || "Nog niet opgegeven."}</dd></div>
                    <div><dt>Afleveren</dt><dd>{ride.deliveryAddress || "Nog niet opgegeven."}</dd></div>
                  </dl>
                ) : (
                  <p className="detail-note">Deze adressen zijn alleen zichtbaar voor de plaatser en de geaccepteerde rijder.</p>
                )}
              </section>

              <Suspense
                fallback={
                  <section className="detail-card ride-map">
                    <h2>Rit live volgen</h2>
                    <p>Kaart laden…</p>
                  </section>
                }
              >
                <RideMapSection ride={ride} />
              </Suspense>
            </div>

            <aside className="detail-side">
              <section className="detail-card detail-action-card">
                <span className="detail-price-label">Vergoeding</span>
                <strong className="detail-price">{formatReward(ride.reward)}</strong>
                <div className="ride-accept">
                  {!isAuthed ? (
                    <>
                      <p>{ride.status === "open" ? "Log in om dit ritje te accepteren." : "Log in om de gegevens van dit ritje te bekijken."}</p>
                      <Link className="button-primary" href={`/login?next=${encodeURIComponent(`/rides/${ride.id}`)}`}>
                        Inloggen
                      </Link>
                    </>
                  ) : ride.status !== "open" ? (
                    ride.isClaimer || ride.isCreator ? (
                      <>
                        <p>{ride.isClaimer ? "Je hebt dit ritje geaccepteerd." : "Dit ritje is geaccepteerd."}</p>
                        <ReleaseRideButton requestId={ride.id} />
                      </>
                    ) : (
                      <p>Dit ritje is geaccepteerd.</p>
                    )
                  ) : ride.isCreator ? (
                    <>
                      <p>Dit is je eigen verzoek; je kunt het niet zelf accepteren.</p>
                      <div className="ride-owner-actions">
                        <DeleteRideButton requestId={ride.id} photoPath={ride.photoPath ?? null} />
                      </div>
                      <details className="ride-edit-inline">
                        <summary className="button-secondary">Bewerk</summary>
                        <EditRequestForm
                          requestId={ride.id}
                          initial={{
                            type: ride.type,
                            itemDescription: ride.itemDescription ?? null,
                            numPeople: ride.numPeople,
                            note: ride.description,
                            vertrekplaats: ride.origin,
                            bestemming: ride.destination,
                            ophaaladres: ride.pickupAddress,
                            afleveradres: ride.deliveryAddress,
                            reward: ride.reward,
                            scheduledAt: ride.scheduledAt,
                            deadline: ride.deadline,
                            contactName: ride.contactName ?? null,
                            photoPath: ride.photoPath ?? null,
                          }}
                        />
                      </details>
                      <InlinePriceForm requestId={ride.id} initialReward={ride.reward} />
                    </>
                  ) : (
                    <AcceptRideButton requestId={ride.id} />
                  )}
                </div>
              </section>

              {ride.status === "claimed" && isAuthed && (ride.isCreator || ride.isClaimer) && !completion && (
                <section className="detail-card">
                  <h2>Ophalen en afleveren</h2>
                  <HandshakePanel
                    requestId={ride.id}
                    role={ride.isCreator ? "creator" : "claimer"}
                    pickupConfirmedAt={handshakes.pickupConfirmedAt}
                    deliveryConfirmedAt={handshakes.deliveryConfirmedAt}
                  />
                </section>
              )}

            </aside>
          </div>

          {ride.status === "claimed" && (
            <section className="detail-card ride-reviews">
              <h2>Beoordelingen</h2>
              {completion ? (
                <p className="ride-completed">
                  Afgerond op {formatDate(completion.completedAt) ?? "onbekende datum"}.
                </p>
              ) : (
                <p className="detail-note">
                  Deze rit is nog niet afgerond. Bevestig het ophalen en afleveren met de QR-codes.
                </p>
              )}

              {isAuthed && (ride.isCreator || ride.isClaimer) && completion && (
                <ReviewForm
                  requestId={ride.id}
                  initialRating={myReview?.rating ?? 0}
                  initialComment={myReview?.comment ?? ""}
                  existing={Boolean(myReview)}
                />
              )}

              {reviews.length ? (
                <ul className="review-list">
                  {reviews.map((review) => (
                    <li key={review.id} className="review-card">
                      <header>
                        <strong>{review.reviewerName}</strong>
                        <Stars value={review.rating} size={16} />
                        <span>{formatDate(review.createdAt)}</span>
                      </header>
                      {review.comment && <p>{review.comment}</p>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="detail-note">Er zijn nog geen beoordelingen geplaatst.</p>
              )}
            </section>
          )}
        </article>
      </main>
    </>
  );
}
