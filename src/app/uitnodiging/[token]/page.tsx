import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HomeAuthButton, HomeAuthProvider } from "@/components/home-auth";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { token: rawToken } = await params;
  const token = normalizeToken(rawToken);
  let label: string | null = null;

  if (token) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("launch_invite_status", { _token: token });
    const row = statusRow(data);
    if (row?.is_valid && row.label) label = row.label;
  }

  const title = label
    ? `Je bent uitgenodigd voor ${label} · Ritjes.com`
    : "Je bent uitgenodigd om mee te testen · Ritjes.com";
  const description = label
    ? `Log in of maak een account en doe mee met ${label}. Lokaal vervoer door mensen onderling.`
    : "Log in of maak een account en doe mee met jouw testgroep. Lokaal vervoer door mensen onderling.";
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ritjes.com").replace(/\/$/, "");

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      siteName: "Ritjes.com",
      type: "website",
      locale: "nl_NL",
      url: token ? `${base}/uitnodiging/${token}` : base,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

type Params = Promise<{ token: string }>;

type InviteStatus = {
  label: string | null;
  is_valid: boolean;
  reason: string;
  spots_left: number | null;
};

function normalizeToken(value: string): string | null {
  const token = value.trim().toLowerCase();
  return /^[a-z0-9_-]{16,64}$/.test(token) ? token : null;
}

function statusRow(data: unknown): InviteStatus | null {
  const row = Array.isArray(data) ? data[0] : data;
  return row && typeof row === "object" ? (row as InviteStatus) : null;
}

function redeemResult(data: unknown): string | null {
  if (typeof data === "string") return data;
  if (Array.isArray(data) && typeof data[0] === "string") return data[0];
  return null;
}

function unavailableText(reason: string): string {
  if (reason === "expired") return "Deze uitnodiging is verlopen. Vraag de beheerder om een nieuwe link.";
  if (reason === "inactive") return "Deze uitnodiging is ingetrokken. Vraag de beheerder om een nieuwe link.";
  if (reason === "full") return "Deze uitnodiging is vol. Vraag de beheerder om een nieuwe link.";
  return "Deze uitnodiging is niet geldig. Controleer de link of vraag de beheerder om een nieuwe.";
}

export default async function InvitePage({ params }: { params: Params }) {
  const { token: rawToken } = await params;
  const token = normalizeToken(rawToken);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let status: InviteStatus | null = null;
  if (token) {
    const { data } = await supabase.rpc("launch_invite_status", { _token: token });
    status = statusRow(data);
  }

  if (user && token) {
    const { data } = await supabase.rpc("redeem_launch_invite", { _token: token });
    const result = redeemResult(data);
    if (result === "ok" || result === "already") {
      redirect("/feed");
    }

    const { data: isTester } = await supabase.rpc("is_launch_tester");
    if (isTester === true) redirect("/feed");

    return (
      <InviteShell title="Deze uitnodiging werkt niet meer">
        <p>{unavailableText(result ?? status?.reason ?? "invalid")}</p>
        <p className="login-small">Je bent wel ingelogd. Vraag de beheerder om een nieuwe uitnodigingslink.</p>
        <Link className="button-secondary" href="/">Naar de homepage</Link>
      </InviteShell>
    );
  }

  if (!token || !status || !status.is_valid) {
    return (
      <InviteShell title="Deze uitnodiging is niet geldig">
        <p>{unavailableText(status?.reason ?? "invalid")}</p>
        <Link className="button-secondary" href="/">Naar de homepage</Link>
      </InviteShell>
    );
  }

  const label = status.label?.trim() || "testgroep";
  const nextPath = `/uitnodiging/${token}`;
  const googleHref = `/api/auth/google?next=${encodeURIComponent(nextPath)}`;
  const spotsText =
    status.spots_left == null
      ? null
      : status.spots_left === 1
        ? "Er is nog 1 plek in deze groep."
        : `Er zijn nog ${status.spots_left} plekken in deze groep.`;

  return (
    <>
      <header className="site-header">
        <Link className="site-brand" href="/" aria-label="Ritjes.com">
          <Image src="/Ritjes_logo.jpeg" alt="Ritjes.com" width={220} height={140} priority />
        </Link>
      </header>
      <main className="login-page invite-page">
        <div className="login-shell">
          <section className="login-intro">
            <span className="login-eyebrow">Uitnodiging · {label}</span>
            <h1>Je bent uitgenodigd om mee te testen.</h1>
            <p>
              Deze link hoort bij de testgroep <strong>{label}</strong>. Log in of maak een account; daarna krijg je
              direct toegang tot Ritjes.com.
            </p>
            <ul className="login-points">
              <li>Inloggen met Google of met je e-mailadres</li>
              <li>Je account wordt automatisch aan deze groep gekoppeld</li>
              <li>Daarna kun je ritjes plaatsen, bekijken en accepteren</li>
            </ul>
            {spotsText && <p className="login-small login-small-light">{spotsText}</p>}
          </section>

          <HomeAuthProvider next={nextPath} allowRegistration>
            <section className="login-card">
              <h2>Meedoen</h2>
              <p>Kies hoe je wilt inloggen. Nieuwe accounts worden direct aan de groep gekoppeld.</p>

              <a className="button-primary invite-google" href={googleHref}>
                Doorgaan met Google
              </a>
              <p className="login-small">
                Door verder te gaan met Google ga je akkoord met de{" "}
                <Link href="/voorwaarden" target="_blank" rel="noreferrer">gebruiksvoorwaarden</Link> en{" "}
                <Link href="/privacyverklaring" target="_blank" rel="noreferrer">privacyverklaring</Link>.
              </p>

              <div className="home-auth-divider">of met e-mail</div>

              <p className="invite-test-notice">
                <strong>Besloten testfase:</strong> Je gebruikt een vroege testversie van Ritjes.com. Deelname is gratis en op eigen risico (alleen voor kleinschalige verzoeken onderling; geen spullen boven € 250).
              </p>

              <div className="login-card-actions">
                <HomeAuthButton mode="login" className="button-secondary">Inloggen met e-mail</HomeAuthButton>
                <HomeAuthButton mode="register" className="button-secondary">Account aanmaken</HomeAuthButton>
              </div>

              <p className="login-small">Je e-mailadres en telefoonnummer zijn niet openbaar zichtbaar.</p>
            </section>
          </HomeAuthProvider>
        </div>
      </main>
    </>
  );
}

function InviteShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <header className="site-header">
        <Link className="site-brand" href="/" aria-label="Ritjes.com">
          <Image src="/Ritjes_logo.jpeg" alt="Ritjes.com" width={220} height={140} priority />
        </Link>
      </header>
      <main className="login-page invite-page">
        <div className="login-shell">
          <section className="login-intro">
            <span className="login-eyebrow">Ritjes.com</span>
            <h1>{title}</h1>
          </section>
          <section className="login-card">{children}</section>
        </div>
      </main>
    </>
  );
}
