import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadRide, publicRouteMapUrl } from "@/lib/rides-server";
import { routeMapMatchesPlaces } from "@/lib/route-map-key";
import { formatRewardLabel } from "@/lib/reward";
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
import { FeedRouteMap } from "@/components/feed-route-map";
import { RideThumb } from "@/components/ride-thumb";
import { ReportBlockActions } from "@/components/report-block-actions";
import { SiteHeader } from "@/components/site-header";

type Params = Promise<{ id: string }>;

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const { ride } = await loadRide(id);
  if (!ride) return { title: "Ritje niet gevonden · Ritjes Rijden" };
  const title = `${ride.title} · ${ride.origin} → ${ride.destination}${ride.isExample ? " · Testritje" : ""}`;
  const description = ride.description ?? `${ride.title} van ${ride.origin} naar ${ride.destination}.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description: ride.description ?? undefined,
      siteName: "Ritjes.com",
      locale: "nl_NL",
      type: "website",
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

function formatScheduledDate(value: string | null): string | null {
  if (!value) return null;
  const dateValue = value.slice(0, 10);
  return formatDate(dateValue);
}

function formatReward(reward: number | null): string {
  return formatRewardLabel(reward);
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
  const completion = ride.status === "claimed" || ride.status === "completed" ? await loadRideCompletion(ride.id) : null;
  const handshakes = ride.status === "claimed"
    ? await loadHandshakeStatus(ride.id)
    : { pickupConfirmedAt: null, deliveryConfirmedAt: null };
  const reviews = ride.status === "claimed" || ride.status === "completed" ? await loadRideReviews(ride.id) : [];
  const myReview = user ? reviews.find((review) => review.reviewerId === user.id) : undefined;

  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  const protocol = headerList.get("x-forwarded-proto") ?? "http";
  const shareText = `Wil iemand ${ride.title} meenemen van ${ride.origin} naar ${ride.destination}? Bekijk op ritjes: ${protocol}://${host}/rides/${ride.id}?v=${Date.now()}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const statusText = ride.status === "open" ? "Open" : ride.status === "completed" || completion ? "Afgerond" : "Geaccepteerd";
  const typeLabel = ride.type === "goederen" ? "Spullen" : "Personen";
  const mapIsCurrent = routeMapMatchesPlaces(ride.routeMapPath, ride.origin, ride.destination);

  return (
    <>
      <SiteHeader next={`/rides/${ride.id}`} />
      <main className="ride-detail rdp-page">
        <Link href="/feed" className="rdp-back">← Alle ritjes</Link>
        <article>
          <section className="rdp-hero">
            <div className="rdp-map">
              <FeedRouteMap
                imageUrl={mapIsCurrent && ride.routeMapPath ? publicRouteMapUrl(ride.routeMapPath) : null}
                from={ride.origin}
                to={ride.destination}
                variant={ride.type === "personen" ? "second" : "first"}
              />
              {ride.isExample && <span className="example-ribbon example-ribbon-hero" aria-hidden="true">Testritje</span>}
            </div>
            <div className="rdp-summary">
              <div className="rdp-badges">
                <span className="rdp-status">{statusText}</span>
                {ride.isUrgent && <span className="rdp-badge-urgent">Spoed</span>}
                <span className="rdp-type">{typeLabel}</span>
                {ride.isExample && <span className="example-badge">Testritje</span>}
              </div>
              <p className="rdp-item-title">{ride.title}</p>
              <h1>
                {ride.origin} <span aria-hidden="true">→</span> {ride.destination}
              </h1>
              <p className="rdp-subtitle">
                {ride.type === "personen" && ride.numPeople
                  ? `Rit voor ${ride.numPeople} ${ride.numPeople === 1 ? "persoon" : "personen"}`
                  : typeLabel}
                {" · "}
                {ride.type === "personen"
                  ? ride.scheduledAt
                    ? formatScheduledDate(ride.scheduledAt)
                    : "Datum flexibel"
                  : ride.deadline
                    ? `Voor ${formatDate(ride.deadline)}`
                    : "Datum flexibel"}
              </p>
              <p className="rdp-intro">
                {ride.description || "Er is geen extra omschrijving toegevoegd."}
              </p>
              <div className="rdp-price">
                <span>Vergoeding</span>
                <strong>{formatReward(ride.reward)}</strong>
              </div>
              {ride.isExample && (
                <p className="rdp-example-note">
                  <strong>Dit is een testritje.</strong> Het staat er als voorbeeld om Ritjes.com te proberen; er is geen echte aanvraag.
                </p>
              )}
              <div className="rdp-actions">
                <a className="rdp-share" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  Deel via WhatsApp
                </a>
                {ride.isCreator && ride.status === "open" && (
                  <a className="rdp-secondary" href="#bewerk">Bewerk</a>
                )}
              </div>
              {ride.isCreator && ride.status === "open" && (
                <p className="rdp-owner-note">Dit is je eigen verzoek; je kunt het niet zelf accepteren.</p>
              )}
            </div>
          </section>

          <div className="rdp-columns">
            <div className="rdp-main">
              {ride.image && (
                <section className="rdp-card">
                  <span className="rdp-eyebrow">Foto</span>
                  <h2>Foto van het item</h2>
                  <RideThumb
                    icon={ride.icon}
                    image={ride.image}
                    title={ride.title}
                    className="detail-photo-large"
                    large
                  />
                </section>
              )}

              <section className="rdp-card">
                <div className="rdp-card-heading">
                  <div>
                    <span className="rdp-eyebrow">Privé</span>
                    <h2>Exacte adressen</h2>
                  </div>
                  <span className="rdp-lock">Alleen zichtbaar voor jou en de rijder</span>
                </div>
                {ride.isCreator || ride.isClaimer ? (
                  <div className="rdp-addresses">
                    <div>
                      <span className="rdp-address-letter">A</span>
                      <div><small>Ophalen</small><strong>{ride.pickupAddress || "Nog niet opgegeven."}</strong></div>
                    </div>
                    <div>
                      <span className="rdp-address-letter rdp-address-letter-b">B</span>
                      <div><small>Afleveren</small><strong>{ride.deliveryAddress || "Nog niet opgegeven."}</strong></div>
                    </div>
                  </div>
                ) : (
                  <p className="detail-note">Details van de route zijn zichtbaar na acceptatie.</p>
                )}
              </section>

              <section className="rdp-card rdp-steps">
                <span className="rdp-eyebrow">Zo werkt het</span>
                <h2>Van ophalen tot beoordeling</h2>
                <ol>
                  <li><span>1</span><div><strong>Accepteer of reageer</strong><p>De rijder neemt contact op via de matchmail.</p></div></li>
                  <li><span>2</span><div><strong>Bevestig het ophalen</strong><p>De plaatser toont de code, de rijder voert hem in.</p></div></li>
                  <li><span>3</span><div><strong>Bevestig het afleveren</strong><p>De rijder toont de code, de ontvanger bevestigt.</p></div></li>
                  <li><span>4</span><div><strong>Beoordeel elkaar</strong><p>Na de rit kunnen beide partijen een review achterlaten.</p></div></li>
                </ol>
              </section>
            </div>

            <aside className="rdp-side">
              <section className="rdp-card rdp-side-action" id="bewerk">
                <span className="rdp-eyebrow">Vergoeding</span>
                <strong className="rdp-side-price">{formatReward(ride.reward)}</strong>
                <div className="ride-accept">
                  {!isAuthed ? (
                    <>
                      <p>{ride.status === "open" ? "Log in om dit ritje te accepteren." : "Log in om de gegevens van dit ritje te bekijken."}</p>
                      <Link className="button-primary" href={`/login?next=${encodeURIComponent(`/rides/${ride.id}`)}`}>
                        Inloggen
                      </Link>
                    </>
                  ) : ride.status === "completed" ? (
                    <p>Deze rit is afgerond.</p>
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
                            isUrgent: ride.isUrgent ?? false,
                          }}
                        />
                      </details>
                      <InlinePriceForm requestId={ride.id} initialReward={ride.reward} />
                    </>
                  ) : (
                    <>
                      <AcceptRideButton requestId={ride.id} />
                      <p className="detail-note">
                        Je ziet het exacte ophaaladres direct na accepteren. Past het niet op je route? Dan kun je de rit daarna direct weer vrijgeven.
                      </p>
                    </>
                  )}
                </div>
              </section>

              {ride.status === "claimed" && isAuthed && (ride.isCreator || ride.isClaimer) && !completion && (
                <section className="rdp-card">
                  <span className="rdp-eyebrow">Afhandeling</span>
                  <h2>Ophalen en afleveren</h2>
                  <HandshakePanel
                    requestId={ride.id}
                    role={ride.isCreator ? "creator" : "claimer"}
                    pickupConfirmedAt={handshakes.pickupConfirmedAt}
                    deliveryConfirmedAt={handshakes.deliveryConfirmedAt}
                  />
                </section>
              )}

              {ride.contactName && (
                <section className="rdp-card rdp-profile">
                  <span className="rdp-eyebrow">Geplaatst door</span>
                  <div className="rdp-profile-row">
                    <span className="rdp-avatar">{ride.contactName.slice(0, 1).toUpperCase()}</span>
                    <div><strong>{ride.contactName}</strong><small>Plaatser van dit verzoek</small></div>
                  </div>
                </section>
              )}

              <section className="rdp-card rdp-safety">
                <span className="rdp-eyebrow">Veilig onderweg</span>
                <h2>Fijn dat je meedoet</h2>
                <ul>
                  <li>Het exacte adres wordt pas gedeeld na acceptatie.</li>
                  <li>Ophalen en afleveren wordt bevestigd met een code.</li>
                  <li>Twijfel je? Neem contact op via <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>.</li>
                </ul>
              </section>

              {isAuthed && !ride.isCreator && ride.createdBy && (
                <ReportBlockActions requestId={ride.id} creatorId={ride.createdBy} />
              )}

            </aside>
          </div>

          {(ride.status === "claimed" || ride.status === "completed") && (
            <section className="rdp-card ride-reviews" id="beoordelingen">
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

        <div className="mobile-ride-bar">
          <span className="mobile-ride-price">
            <small>Vergoeding</small>
            <strong>{formatReward(ride.reward)}</strong>
          </span>
          {!isAuthed ? (
            <Link className="button-primary" href={`/login?next=${encodeURIComponent(`/rides/${ride.id}`)}`}>Inloggen</Link>
          ) : ride.status === "completed" ? (
            <a className="button-secondary" href="#beoordelingen">Bekijk beoordelingen</a>
          ) : ride.status !== "open" ? (
            <a className="button-secondary" href="#bewerk">Bekijk afhandeling</a>
          ) : ride.isCreator ? (
            <a className="button-secondary" href="#bewerk">Bewerk</a>
          ) : (
            <AcceptRideButton requestId={ride.id} />
          )}
        </div>
      </main>
    </>
  );
}
