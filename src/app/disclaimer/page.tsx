import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Disclaimer · Ritjes.com" };

export default function DisclaimerPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <Link href="/">← Terug naar Ritjes.com</Link>
        <h1>Disclaimer</h1>
        <p>Versie 1.0 · 4 december 2026</p>

        <h2>1. Algemene informatie</h2>
        <p>Ritjes.com is een platform waarop gebruikers vervoer-verzoeken kunnen plaatsen en daarop kunnen reageren. Ritjes.com voert zelf geen vervoer uit en is geen partij bij de afspraken tussen gebruikers.</p>

        <h2>2. Afspraken tussen gebruikers</h2>
        <p>Gebruikers maken zelf afspraken over uitvoering, tijd, vergoeding, ophalen en afleveren. Controleer zelf of een afspraak veilig, haalbaar en wettelijk is. Ritjes.com kan niet garanderen dat een verzoek wordt geaccepteerd of uitgevoerd.</p>

        <h2>3. Informatie op de site</h2>
        <p>We proberen de informatie actueel en juist te houden, maar kunnen niet garanderen dat alle gegevens van gebruikers, routes, foto’s of beschikbaarheid correct of volledig zijn. Aan informatie op de site kunnen geen rechten worden ontleend.</p>

        <h2>4. Aansprakelijkheid</h2>
        <p>Voor zover wettelijk toegestaan is Ritjes.com niet aansprakelijk voor schade die voortvloeit uit afspraken of vervoer tussen gebruikers, uit onjuiste informatie van gebruikers, of uit tijdelijke onbeschikbaarheid van de site. Deze disclaimer beperkt geen aansprakelijkheid die wettelijk niet mag worden uitgesloten.</p>

        <h2>5. Externe links en diensten</h2>
        <p>De site kan verwijzen naar externe websites of diensten, zoals kaarten, betaaldiensten of e-maildiensten. Voor het gebruik daarvan gelden de voorwaarden en het privacybeleid van die aanbieder.</p>

        <h2>6. Intellectueel eigendom</h2>
        <p>De naam, het logo en de vormgeving van Ritjes.com mogen niet zonder toestemming worden gebruikt. Foto’s en teksten die gebruikers plaatsen, blijven eigendom van de gebruiker; de gebruiker geeft Ritjes.com toestemming ze te tonen voor de dienst.</p>

        <h2>7. Contact</h2>
        <p>Vragen over deze disclaimer kun je sturen naar <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>. Zie ook het <Link href="/privacyverklaring">privacybeleid</Link>, het <Link href="/cookiebeleid">cookiebeleid</Link> en de <Link href="/voorwaarden">gebruiksvoorwaarden</Link>.</p>
      </main>
    </>
  );
}
