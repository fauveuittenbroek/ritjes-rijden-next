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
        <p>Versie 1.1 · 18 december 2026</p>

        <h2>1. Wat zijn cookies?</h2>
        <p>Cookies zijn kleine tekstbestanden die een website op je apparaat plaatst. Ritjes.com gebruikt uitsluitend noodzakelijke cookies en vergelijkbare technieken om veilig inloggen mogelijk te maken en de website goed te laten functioneren.</p>

        <h2>2. Welke cookies gebruiken we?</h2>
        <ul>
          <li><strong>Noodzakelijke inlogcookies:</strong> Supabase slaat je sessie op zodat je veilig ingelogd blijft. Zonder deze cookies kun je niet inloggen, een verzoek plaatsen of reageren.</li>
          <li><strong>Beveiligingscookie voor Google-login:</strong> wanneer je kiest voor “Doorgaan met Google”, bewaren we tijdelijk een beveiligingscode en flow-ID om het inlogproces veilig af te ronden. Deze gegevens verdwijnen automatisch na ongeveer 10 minuten of direct na het inloggen. Let op: op het inlogscherm van Google zelf is het eigen privacy- en cookiebeleid van Google van toepassing.</li>
          <li><strong>Beveiligings- en voorkeurscookies:</strong> cookies die nodig zijn om formulieren en verzoeken te beschermen tegen misbruik en om je sessie geldig te houden.</li>
        </ul>
        <p>We gebruiken momenteel geen advertentie-, tracking- of marketingcookies en geen analytische cookies van derden. Daarom tonen we geen cookiebanner met trackingkeuzes.</p>

        <h2>3. Bewaartermijn</h2>
        <p>Sessiecookies verdwijnen wanneer je uitlogt of je browser sluit. De tijdelijke beveiligingscookie voor Google-login verloopt na ongeveer 10 minuten. Overige noodzakelijke sessie- en beveiligingsgegevens blijven bewaard zolang je ingelogd bent of totdat de sessie automatisch verloopt.</p>

        <h2>4. Cookies beheren</h2>
        <p>Je kunt cookies altijd verwijderen of blokkeren via de instellingen van je browser. Houd er rekening mee dat inloggen en het plaatsen of beheren van verzoeken op Ritjes.com niet meer werken als je noodzakelijke cookies blokkeert. Het verwijderen van cookies logt je uit.</p>

        <h2>5. Wijzigingen en contact</h2>
        <p>Als we in de toekomst nieuwe diensten toevoegen die andere cookies plaatsen (zoals betaaldiensten of websitestatistieken), passen we dit cookiebeleid vooraf aan. Vragen over cookies kun je sturen naar <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>. Zie ook onze <Link href="/voorwaarden">gebruiksvoorwaarden</Link>, onze <Link href="/privacyverklaring">privacyverklaring</Link> en de <Link href="/disclaimer">disclaimer</Link>.</p>
      </main>
    </>
  );
}
