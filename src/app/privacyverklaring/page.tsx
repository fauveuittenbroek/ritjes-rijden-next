import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Privacyverklaring · Ritjes.com" };

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <Link href="/">← Terug naar Ritjes.com</Link>
        <h1>Privacyverklaring</h1>
        <p>Versie 1.1 · 18 december 2026</p>

        <h2>1. Wie is verantwoordelijk?</h2>
        <p>Hydronexus B.V. (handelend onder de naam Ritjes.com), gevestigd te Julianalaan 18, 3626 AM Nieuwer Ter Aa, KvK-nummer 97999318, is verwerkingsverantwoordelijke voor de verwerking van persoonsgegevens via deze website. Contact: <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>.</p>

        <h2>2. Welke gegevens verwerken we?</h2>
        <ul>
          <li><strong>Accountgegevens:</strong> je e-mailadres voor accountbevestiging, inloggen en noodzakelijke servicemails, je voornaam, woonplaats of weergavenaam, een eventueel opgegeven telefoonnummer en een profielfoto als je die uploadt.</li>
          <li><strong>Verzoekgegevens:</strong> gegevens die je in een verzoek invult, zoals vertrek, bestemming, exact ophaaladres, exact afleveradres, instructies, datum/tijd, vergoeding, type verzoek (spullen of aantal personen) en eventuele foto’s.</li>
          <li><strong>Tegenvoorstellen en berichten:</strong> tegenvoorstellen die je doet of ontvangt, zoals het voorgestelde bedrag, je korte bericht en de status daarvan.</li>
          <li><strong>Wachtlijstgegevens:</strong> je e-mailadres, woonplaats en toestemmingsmoment wanneer je je aanmeldt voor e-mailupdates over de lancering.</li>
          <li><strong>Buurtmeldingen:</strong> je gekozen meldingsplaats, bijbehorende coördinaten, gekozen straal/afstand en het tijdstip van aanmelding wanneer je buurtmeldingen aanzet.</li>
          <li><strong>Controle- en loggegevens:</strong> gebeurtenissen rond het accepteren, vrijgeven en wijzigen van verzoeken, het versienummer en tijdstip van jouw akkoord met de gebruiksvoorwaarden en privacyverklaring, en technische verbindingsgegevens die nodig zijn om de website veilig en werkend te houden.</li>
        </ul>

        <h2>3. Waarom en op welke grondslag verwerken we die?</h2>
        <ul>
          <li><strong>Uitvoering van de overeenkomst:</strong> we verwerken account-, verzoek- en voorstelgegevens om Ritjes.com te leveren, verzoeken te tonen en gebruikers met elkaar in contact te brengen.</li>
          <li><strong>Toestemming:</strong> als je je aanmeldt voor lanceringsupdates gebruiken we je e-mailadres en woonplaats om de lancering per regio te plannen en je op de hoogte te houden. Als je buurtmeldingen aanzet, gebruiken we je e-mailadres, woonplaats en bijbehorende coördinaten om te bepalen welke nieuwe verzoeken binnen jouw gekozen afstand vallen en je daarover te mailen. Je kunt je toestemming op elk moment intrekken via je account of de afmeldlink.</li>
          <li><strong>Gerechtvaardigd belang / wettelijke plicht:</strong> we verwerken beveiligings- en gebeurtenisgegevens (inclusief akkoordlogs) om de dienst veilig te beheren, misbruik te voorkomen en eventuele geschillen of meldingen te kunnen behandelen.</li>
        </ul>

        <h2>4. Wat is zichtbaar voor anderen?</h2>
        <p>Verzoeken zijn zichtbaar voor bezoekers of geautoriseerde gebruikers van het platform (afhankelijk van de actieve toegangsinstellingen). De ingevulde weergavenaam, route, algemene verzoekinformatie en foto kunnen daarom door hen worden gezien. Vul in openbare velden geen gevoelige informatie in.</p>
        <p>Exacte ophaal- en afleveradressen zijn niet openbaar en worden uitsluitend getoond aan de plaatser en de ingelogde rijder wiens voorstel is geaccepteerd. Je e-mailadres en (indien opgegeven) telefoonnummer worden niet openbaar op de site getoond. Wanneer een verzoek wordt geaccepteerd, delen we naam en contactgegevens (e-mailadres en, indien opgegeven, telefoonnummer) tussen plaatser en rijder zodat jullie de rit direct kunnen afstemmen. E-mailadressen van de wachtlijst zijn nooit openbaar.</p>

        <h2>5. Dienstverleners, kaarten en doorgifte buiten de EER</h2>
        <p>Voor het functioneren van de website schakelen we de volgende dienstverleners in:</p>
        <ul>
          <li>Supabase (accounts, database en foto-opslag);</li>
          <li>Netlify (hosting van de website);</li>
          <li>Resend (verzending van noodzakelijke servicemails);</li>
          <li>PDOK Locatieserver van de Nederlandse overheid (adressuggesties op basis van ingetypte adressen);</li>
          <li>OpenStreetMap, Nominatim en OSRM (plaats- en routeweergave).</li>
        </ul>
        <p>Deze partijen ontvangen alleen de gegevens die nodig zijn voor hun taak, zoals plaatsnamen, adressen, routecoördinaten of technische verbindingsgegevens. Enkele technische dienstverleners (waaronder Supabase, Netlify en Resend) zijn gevestigd in de Verenigde Staten of maken gebruik van internationale infrastructuur. Waar mogelijk kiezen wij voor opslag binnen de Europese Economische Ruimte (EER). Voor zover persoonsgegevens buiten de EER worden verwerkt, zorgen wij voor passende wettelijke waarborgen, zoals het EU-VS Data Privacy Framework of door de Europese Commissie goedgekeurde standaardcontractbepalingen (Standard Contractual Clauses).</p>

        <h2>6. Bewaartermijnen (testfase)</h2>
        <p>Omdat Ritjes.com in een besloten testfase draait, bewaren we persoonsgegevens niet langer dan nodig voor het uitvoeren en evalueren van de test:</p>
        <ul>
          <li><strong>Testaccounts, verzoeken, tegenvoorstellen en logs:</strong> gedurende de testfase en tot uiterlijk 6 maanden na afronding daarvan, waarna testgegevens worden verwijderd of geanonimiseerd (tenzij je toestemming geeft om je account mee te nemen naar de definitieve versie).</li>
          <li><strong>Wachtlijstgegevens:</strong> totdat je je afmeldt of tot uiterlijk 6 maanden nadat de lanceringsupdates zijn afgerond.</li>
          <li><strong>Buurtmeldingen:</strong> worden direct verwijderd zodra je buurtmeldingen uitschakelt in je account.</li>
        </ul>
        <p>Je kunt op elk moment verzoeken om directe verwijdering van je testaccount en gegevens via <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>.</p>

        <h2>7. Jouw rechten</h2>
        <p>Je hebt het recht op inzage, correctie, verwijdering en (waar van toepassing) beperking van de verwerking, bezwaar en gegevensoverdraagbaarheid. Stuur je verzoek naar <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>. We reageren uiterlijk binnen één maand. Je hebt daarnaast altijd het recht om een klacht in te dienen bij de Autoriteit Persoonsgegevens.</p>

        <h2>8. Cookies en beveiliging</h2>
        <p>De website gebruikt uitsluitend noodzakelijke sessie- en beveiligingscookies om je veilig ingelogd te houden en geen advertentie- of marketingcookies. Zie ons <Link href="/cookiebeleid">cookiebeleid</Link> voor meer informatie. We nemen passende technische en organisatorische maatregelen om persoonsgegevens te beveiligen, maar geen enkele internetdienst kan absolute veiligheid garanderen.</p>

        <h2>9. Wijzigingen en contact</h2>
        <p>Bij belangrijke wijzigingen van deze privacyverklaring informeren we gebruikers via de website of e-mail. Vragen over privacy kun je sturen naar <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>.</p>

        <p>Lees ook onze <Link href="/voorwaarden">gebruiksvoorwaarden</Link>, ons <Link href="/cookiebeleid">cookiebeleid</Link> en de <Link href="/disclaimer">disclaimer</Link>.</p>
      </main>
    </>
  );
}
