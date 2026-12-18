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
        <p>Versie 1.1 · 18 december 2026</p>

        <h2>1. Algemene informatie (besloten testfase)</h2>
        <p>Ritjes.com is een testomgeving in ontwikkeling, beheerd door Hydronexus B.V. Op dit platform kunnen uitgenodigde testgebruikers vrijblijvend vervoersverzoeken testen en op elkaar reageren. Ritjes.com voert zelf geen vervoer uit, is geen partij bij afspraken tussen gebruikers en geeft geen garanties over de werking of beschikbaarheid tijdens de testfase.</p>

        <h2>2. Afspraken tussen gebruikers</h2>
        <p>Gebruikers maken zelf afspraken over uitvoering, tijdstip, vergoeding, ophalen en afleveren. Controleer altijd zelf of een afspraak veilig, haalbaar, verzekerd en wettelijk toegestaan is. Ritjes.com kan niet garanderen dat een verzoek wordt geaccepteerd of uitgevoerd.</p>

        <h2>3. Informatie op de site</h2>
        <p>We spannen ons in om de informatie op de website actueel en juist te houden, maar kunnen niet garanderen dat alle gegevens van gebruikers, routes, reistijden, foto’s of beschikbaarheid foutloos of volledig zijn. Aan de informatie op de website kunnen geen rechten worden ontleend.</p>

        <h2>4. Aansprakelijkheid</h2>
        <p>Voor zover wettelijk toegestaan is Hydronexus B.V. (Ritjes.com) niet aansprakelijk voor schade die voortvloeit uit afspraken of vervoer tussen gebruikers, uit onjuiste informatie van gebruikers, of uit tijdelijke onbeschikbaarheid van de website. Deze disclaimer beperkt geen aansprakelijkheid die op grond van dwingend recht niet mag worden uitgesloten. Zie voor de volledige regeling onze <Link href="/voorwaarden">gebruiksvoorwaarden</Link>.</p>

        <h2>5. Externe links en diensten</h2>
        <p>De website kan verwijzen naar of gebruikmaken van externe diensten, zoals kaart-, route-, inlog-, e-mail- of eventuele betaaldiensten. Voor het gebruik van die externe diensten gelden de voorwaarden en het privacybeleid van de betreffende aanbieder.</p>

        <h2>6. Intellectueel eigendom</h2>
        <p>De naam Ritjes.com, het logo, de vormgeving en de eigen teksten van het platform zijn eigendom van Hydronexus B.V. en mogen niet zonder voorafgaande schriftelijke toestemming worden gebruikt. Foto’s en teksten die gebruikers plaatsen blijven eigendom van de gebruiker; de gebruiker geeft Ritjes.com toestemming deze te tonen voor het uitvoeren van de dienst.</p>

        <h2>7. Contact</h2>
        <p>Vragen over deze disclaimer kun je sturen naar <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>. Zie ook onze <Link href="/voorwaarden">gebruiksvoorwaarden</Link>, onze <Link href="/privacyverklaring">privacyverklaring</Link> en het <Link href="/cookiebeleid">cookiebeleid</Link>.</p>
      </main>
    </>
  );
}
