import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AccountForm } from "@/components/account-form";
import { AccountEmailForm } from "@/components/account-email-form";
import { DeleteAccountButton } from "@/components/delete-account-button";
import { ProfileNameForm } from "@/components/profile-name-form";
import { ProfileDetailsForm } from "@/components/profile-details-form";
import { ProfilePhotoForm } from "@/components/profile-photo-form";
import { RideAlertForm } from "@/components/ride-alert-form";
import { HashScroll } from "@/components/hash-scroll";
import { LogoutButton } from "@/components/logout-button";
import { UnblockButton } from "@/components/unblock-button";
import { SiteHeader } from "@/components/site-header";
import { Stars } from "@/components/stars";
import { loadReceivedReviews } from "@/lib/reviews";
import { loadPublicRides } from "@/lib/rides-server";
import { formatNlPhone, nationalMobileInput } from "@/lib/phone";

export const metadata: Metadata = { title: "Mijn account · Ritjes.com" };

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, phone, woonplaats, account_type, avatar_path, email_notifications")
    .eq("id", user.id)
    .maybeSingle();
  const { data: rideAlertData } = await supabase
    .from("ride_alerts")
    .select("enabled, radius_km")
    .eq("user_id", user.id)
    .maybeSingle();
  const rideAlert = rideAlertData as { enabled: boolean | null; radius_km: number | null } | null;

  const metadataName = user.user_metadata?.display_name;
  const initialName = profile?.display_name?.trim() || (typeof metadataName === "string" ? metadataName : "");
  const phone = profile?.phone?.trim() || (typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone : "");
  const woonplaats =
    profile?.woonplaats?.trim() ||
    (typeof user.user_metadata?.woonplaats === "string" ? user.user_metadata.woonplaats.trim() : "");
  const displayPhone = formatNlPhone(phone);
  const accountType = profile?.account_type === "zakelijk" ? "Zakelijk" : "Particulier";
  const displayName = initialName || "Stel je naam in";
  const [{ reviews, average }, loadedRides] = await Promise.all([
    loadReceivedReviews(user.id),
    loadPublicRides({ supabase, userId: user.id, includeOwnership: true }),
  ]);
  const { data: blockedRows } = await supabase.rpc("get_blocked_users");
  const blockedUsers = (blockedRows ?? []) as Array<{ user_id: string; display_name: string | null }>;
  const myRides = loadedRides
    .filter((ride) => ride.createdBy === user.id || ride.claimedBy === user.id)
    .slice(0, 6);

  return (
    <>
      <SiteHeader hideAccount />
      <main className="account-page">
        <HashScroll />
        <div className="account-head">
          <div>
            <span className="account-eyebrow">Mijn account</span>
            <h1>Hallo{initialName ? `, ${initialName.split(/\s+/)[0]}` : ""}</h1>
            <p>Bekijk en beheer je gegevens, naam en wachtwoord.</p>
          </div>
        </div>

        <div className="account-grid">
          <aside className="account-card account-summary">
            <ProfilePhotoForm
              userId={user.id}
              displayName={initialName || user.email || "Gebruiker"}
              initialPath={profile?.avatar_path ?? null}
            />
            <h2>{displayName}</h2>
            <p className="account-email">{user.email}</p>
            <span className="account-badge">Actief account</span>
            <dl>
              <div>
                <dt>Type</dt>
                <dd>{accountType}</dd>
              </div>
              <div>
                <dt>Woonplaats</dt>
                <dd>{woonplaats || "Niet ingevuld"}</dd>
              </div>
              <div>
                <dt>Telefoon</dt>
                <dd>{displayPhone || "Niet ingevuld"}</dd>
              </div>
            </dl>
            <p className="account-note">
              Je e-mailadres en telefoonnummer zijn niet openbaar zichtbaar.
            </p>
            <a className="account-edit-link" href="#contactgegevens">Contactgegevens aanpassen</a>
          </aside>

          <div className="account-main">
            <section className="account-card">
              <div className="account-card-head">
                <h2>Mijn ritjes</h2>
                <Link href="/feed?filter=placed">Bekijk alles</Link>
              </div>
              {myRides.length ? (
                <ul className="account-ride-list">
                  {myRides.map((ride) => {
                    const placed = ride.createdBy === user.id;
                    return (
                      <li key={ride.id}>
                        <Link href={`/rides/${ride.id}`} className="account-ride">
                          <span className="account-ride-route">{ride.origin} → {ride.destination}</span>
                          <span className="account-ride-title">{ride.title}</span>
                          <span className="account-ride-meta">
                            <span className={placed ? "account-ride-label" : "account-ride-label account-ride-label-accepted"}>
                              {placed ? "Geplaatst" : "Geaccepteerd"}
                            </span>
                            <span className={ride.status === "open" ? "account-ride-status" : "account-ride-status accepted"}>
                              {ride.status === "open" ? "Open" : ride.status === "completed" ? "Afgerond" : "Geaccepteerd"}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="account-muted">Je hebt nog geen eigen ritjes.</p>
              )}
            </section>

            <section className="account-card">
              <h2>Beoordelingen</h2>
              {average !== null ? (
                <>
                  <div className="account-rating">
                    <Stars value={Math.round(average)} size={20} />
                    <strong>{average.toFixed(1)}</strong>
                    <span>{reviews.length} {reviews.length === 1 ? "beoordeling" : "beoordelingen"}</span>
                  </div>
                  <ul className="review-list review-list-compact">
                    {reviews.slice(0, 5).map((review) => (
                      <li key={review.id} className="review-card">
                        <header>
                          <strong>{review.reviewerName}</strong>
                          <Stars value={review.rating} size={14} />
                          <span>{new Date(review.createdAt).toLocaleDateString("nl-NL")}</span>
                        </header>
                        {review.comment && <p>{review.comment}</p>}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="account-muted">Je hebt nog geen beoordelingen ontvangen.</p>
              )}
            </section>

            <section className="account-card">
              <h2>Profiel</h2>
              <p className="account-muted">Deze naam wordt getoond bij je verzoeken.</p>
              <ProfileNameForm userId={user.id} initialName={initialName} />
            </section>

            <section className="account-card" id="meldingen">
              <h2>Buurtmeldingen</h2>
              <p className="account-muted">
                Ontvang een e-mail als er een nieuw ritje in jouw buurt wordt geplaatst.
              </p>
              <RideAlertForm
                place={woonplaats}
                initialEnabled={Boolean(rideAlert?.enabled)}
                initialRadius={rideAlert?.radius_km ?? 15}
                initialEmailNotifications={profile?.email_notifications !== false}
              />
            </section>

            <section className="account-card" id="contactgegevens">
              <h2>Contactgegevens</h2>
              <p className="account-muted">
                Je telefoonnummer en woonplaats zijn niet openbaar. Na een match delen we je telefoonnummer met de andere partij.
              </p>
              <ProfileDetailsForm
                userId={user.id}
                initialPhone={nationalMobileInput(phone)}
                initialWoonplaats={woonplaats}
                initialEmailNotifications={profile?.email_notifications !== false}
              />
            </section>

            <section className="account-card">
              <h2>E-mailadres</h2>
              <p className="account-muted">Je huidige adres is {user.email}. Na wijzigen ontvang je een bevestigingsmail.</p>
              <AccountEmailForm initialEmail={user.email ?? ""} />
            </section>

            <section className="account-card">
              <h2>Wachtwoord</h2>
              <p className="account-muted">
                Je bent al ingelogd. Stel hier alleen een nieuw wachtwoord in als je dat wilt wijzigen.
              </p>
              <AccountForm />
            </section>

            <section className="account-card account-danger">
              <h2>Uitloggen</h2>
              <p className="account-muted">Log uit op dit apparaat. Je kunt daarna weer inloggen met je e-mailadres.</p>
              <LogoutButton />
            </section>

            <section className="account-card">
              <h2>Geblokkeerde gebruikers</h2>
              {blockedUsers.length ? (
                <ul className="account-blocked-list">
                  {blockedUsers.map((blockedUser) => (
                    <li key={blockedUser.user_id}>
                      <span>{blockedUser.display_name || "Gebruiker"}</span>
                      <UnblockButton userId={blockedUser.user_id} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="account-muted">Je hebt geen gebruikers geblokkeerd.</p>
              )}
            </section>

            <section className="account-card">
              <h2>Mijn gegevens</h2>
              <p className="account-muted">Download een JSON-bestand met je profiel, ritten en beoordelingen.</p>
              <a className="button-secondary" href="/api/account/export">Gegevens exporteren</a>
            </section>

            <section className="account-card account-danger">
              <h2>Account verwijderen</h2>
              <p className="account-muted">
                Je account, geplaatste ritten en beoordelingen worden verwijderd. Dit kan niet ongedaan worden gemaakt.
              </p>
              <DeleteAccountButton />
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
