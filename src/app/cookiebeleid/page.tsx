import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Cookiebeleid · Ritjes.com" };

export default function CookiePolicyPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <Link href="/">← Terug naar Ritjes.com</Link>
        <h1>Cookiebeleid</h1>
        <p>Versie 1.0 · 4 december 2026</p>

        <h2>1. Wat zijn cookies?</h2>
        <p>Cookies zijn kleine bestanden die een website op je apparaat plaatst. Ritjes.com gebruikt cookies en vergelijkbare technieken om inloggen mogelijk te maken en de site veilig te laten werken.</p>

        <h2>2. Welke cookies gebruiken we?</h2>
        <ul>
          <li><strong>Noodzakelijke inlogcookies:</strong> Supabase slaat je sessie op zodat je ingelogd blijft. Zonder deze cookies kun je niet inloggen of een verzoek plaatsen.</li>
          <li><strong>Beveiligingscookie voor Google-login:</strong> tijdens het inloggen bewaren we tijdelijk een beveiligingscode en flow-ID. Deze verdwijnen automatisch na ongeveer 10 minuten of zodra het inloggen is afgerond.</li>
          <li><strong>Voorkeuren en beveiliging:</strong> cookies die nodig zijn om verzoeken te beschermen tegen misbruik en om je sessie geldig te houden.</li>
        </ul>
        <p>We gebruiken momenteel geen advertentie-, tracking- of marketingcookies en geen analytische cookies van derden.</p>

        <h2>3. Bewaartermijn</h2>
        <p>Sessiecookies verdwijnen wanneer je uitlogt of je browser sluit. De tijdelijke inlogcookie voor Google verloopt na ongeveer 10 minuten. Beveiligings- en sessiegegevens kunnen langer bewaard blijven zolang je ingelogd bent of je account actief is.</p>

        <h2>4. Cookies beheren</h2>
        <p>Je kunt cookies verwijderen of blokkeren via de instellingen van je browser. Blokkeer je noodzakelijke cookies, dan werken inloggen en bepaalde onderdelen van Ritjes.com niet meer. Het verwijderen van cookies logt je mogelijk uit.</p>

        <h2>5. Wijzigingen en contact</h2>
        <p>Bij belangrijke wijzigingen passen we deze pagina aan. Vragen over cookies kun je sturen naar <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>. Zie ook het <Link href="/privacyverklaring">privacybeleid</Link> en de <Link href="/voorwaarden">gebruiksvoorwaarden</Link>.</p>
      </main>
    </>
  );
}
