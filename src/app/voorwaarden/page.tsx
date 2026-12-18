import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Gebruiksvoorwaarden · Ritjes.com" };

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <Link href="/">← Terug naar Ritjes.com</Link>
        <h1>Gebruiksvoorwaarden</h1>
        <p>Versie 1.1 · 18 december 2026</p>

        <h2>1. Besloten testfase (pilot) en rol van Ritjes.com</h2>
        <p>Ritjes.com bevindt zich momenteel in een besloten, kosteloze testfase (pilot) voor een beperkte groep uitgenodigde testgebruikers. Het doel van deze test is om de werking en gebruiksvriendelijkheid van het platform te onderzoeken. Aan deelname aan de test kunnen geen rechten op voortzetting, beschikbaarheid of opslag van gegevens worden ontleend; testverzoeken en accounts kunnen tijdens of na afloop van de testfase worden gewijzigd of verwijderd.</p>
        <p>Ritjes.com is uitsluitend een technisch bemiddelingsplatform waarop testgebruikers vervoersverzoeken kunnen plaatsen en daarop kunnen reageren. Ritjes.com voert zelf geen vervoer uit, treedt niet op als vervoerder of expediteur en is geen partij bij afspraken tussen gebruikers. De testfase is uitsluitend bedoeld voor kleinschalige, particuliere verzoeken (geen zakelijk/MKB-transport en geen waardevolle goederen boven € 250).</p>
        <p>Beheerder van deze testomgeving: Hydronexus B.V. (testproject Ritjes.com), gevestigd te Julianalaan 18, 3626 AM Nieuwer Ter Aa, ingeschreven bij de Kamer van Koophandel onder KvK-nummer 97999318. Contact: <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>.</p>

        <h2>2. Account, leeftijd en hoedanigheid</h2>
        <p>Om een verzoek te plaatsen of te reageren heb je een account nodig. Je moet minimaal 18 jaar oud zijn om Ritjes.com te gebruiken. Je registreert je met een geldig e-mailadres dat je bevestigt en een voornaam of weergavenaam (en eventueel een telefoonnummer). Houd je inloggegevens vertrouwelijk en je accountgegevens actueel. Je bent zelf verantwoordelijk voor alle activiteiten via jouw account.</p>
        <p>Gebruikers geven eerlijk aan of zij handelen als particulier of als zakelijke gebruiker (zoals ZZP of MKB). Let op: wanneer twee particulieren onderling een afspraak maken via Ritjes.com, is het wettelijk consumentenrecht niet op die onderlinge afspraak van toepassing.</p>

        <h2>3. Verzoeken, tegenvoorstellen en gedrag</h2>
        <p>Je bent volledig verantwoordelijk voor de juistheid en volledigheid van je verzoek en voor de afspraken die je met andere gebruikers maakt. Deel in openbare tekstvelden geen gevoelige persoonsgegevens die je niet met anderen wilt delen. Afhankelijk van de actieve toegangsinstellingen kunnen verzoeken (zonder exacte huisadressen en contactgegevens) zichtbaar zijn voor bezoekers of ingelogde gebruikers.</p>
        <p>Je mag het platform niet misbruiken, anderen lastigvallen of materiaal plaatsen waarop rechten van derden rusten. Voor iedere foto die je uploadt, verklaar je bevoegd te zijn deze te delen.</p>
        <p>Een plaatser mag een ontvangen aanbod of tegenvoorstel accepteren. Bij acceptatie van een tegenvoorstel wordt de voorgestelde vergoeding overgenomen, wordt het verzoek gereserveerd voor de betreffende rijder en vervallen eventuele andere openstaande voorstellen automatisch.</p>

        <h2>4. Regels voor personenvervoer</h2>
        <p>Het aanbieden of uitvoeren van beroepsmatig of winstgevend personenvervoer zonder vergunning is wettelijk verboden (Wet personenvervoer 2000).</p>
        <ul>
          <li>Particuliere rijders mogen personen uitsluitend meenemen op basis van kostendekking (het delen van werkelijke brandstof- en reiskosten, zonder winstoogmerk).</li>
          <li>Personenvervoer tegen commerciële betaling of met winstoogmerk is uitsluitend toegestaan voor rijders die beschikken over een geldige taxivergunning (KIWA) en voldoen aan alle wettelijke eisen voor taxivervoer.</li>
        </ul>

        <h2>5. Regels voor goederenvervoer en verboden goederen</h2>
        <ul>
          <li><strong>Vervoersvergunning (NIWO):</strong> Indien een rijder beroepsmatig of tegen betaling goederen van derden vervoert met een voertuig (of combinatie van voertuig en aanhanger) met een laadvermogen van meer dan 500 kg of een toegestane maximummassa van meer dan 2.500 kg, garandeert de rijder te beschikken over een geldige Eurovergunning (NIWO) en alle overige wettelijk vereiste documenten.</li>
          <li><strong>Internationaal vervoer:</strong> Bij grensoverschrijdend vervoer zijn plaatser en rijder zelf verantwoordelijk voor naleving van toepasselijke internationale vervoersregels (waaronder het CMR-verdrag) en douane- en invoervoorschriften.</li>
          <li><strong>Verboden goederen:</strong> Het is strikt verboden verzoeken te plaatsen of uit te voeren voor illegale, gestolen of gevaarlijke zaken, waaronder in ieder geval: verdovende middelen (drugs), wapens en munitie, contant geld, waardepapieren, identiteitsbewijzen, levende dieren, bederfelijke waren zonder geschikte voorzieningen, en gevaarlijke stoffen (ADR) zoals vuurwerk, gasflessen, brandbare vloeistoffen en losse grote lithiumaccu’s.</li>
          <li><strong>Inspectierecht:</strong> De rijder heeft het recht en de eigen verantwoordelijkheid om de inhoud van te vervoeren goederen vóór vertrek te controleren. Een rijder is nooit verplicht een afgesloten pakket met onbekende of verdachte inhoud mee te nemen en mag een verzoek in dat geval direct weigeren.</li>
        </ul>

        <h2>6. Afspraken, rijbewijs en verzekering</h2>
        <p>Plaatser en rijder maken zelf afspraken over uitvoering, tijdstip, overdracht, vergoeding en eventuele betaling. Ritjes.com houdt momenteel geen betalingen aan en is geen partij bij de uitvoering of afrekening. Controleer altijd zelf of een afspraak veilig, haalbaar en wettelijk is.</p>
        <p>Elke rijder verklaart en garandeert te beschikken over:</p>
        <ul>
          <li>een geldig rijbewijs voor het gebruikte voertuig;</li>
          <li>een verkeersveilig en wettelijk goedgekeurd voertuig;</li>
          <li>een geldige WAM-autoverzekering die de betreffende rit dekt.</li>
        </ul>
        <p>Let op: vervoerde spullen van derden vallen doorgaans niet onder een standaard autoverzekering, en sommige particuliere autoverzekeringen sluiten betaald vervoer uit. Gebruikers zijn zelf verantwoordelijk voor het controleren van hun polisvoorwaarden en het desgewenst afsluiten van een aanvullende transport- of goederenverzekering.</p>

        <h2>7. Intellectueel eigendom</h2>
        <p>De naam Ritjes.com, het logo, de vormgeving, software en teksten op het platform zijn eigendom van Hydronexus B.V. (of haar licentiegevers) en mogen niet zonder voorafgaande schriftelijke toestemming worden gekopieerd of gebruikt. Foto’s en teksten die gebruikers plaatsen blijven eigendom van de gebruiker; door plaatsing geef je Ritjes.com een niet-exclusieve, kosteloze toestemming om deze te tonen en te verwerken voor het uitvoeren van de dienst.</p>

        <h2>8. Beschikbaarheid, aansprakelijkheid en vrijwaring</h2>
        <p>Omdat Ritjes.com in een testfase draait, wordt het platform aangeboden zoals het op dat moment functioneert (“as is”). We garanderen niet dat de website foutloos of ononderbroken werkt, of dat een verzoek wordt geaccepteerd of uitgevoerd. Deelname aan de test en het maken of uitvoeren van vervoersafspraken geschiedt volledig op eigen risico.</p>
        <p>Voor zover wettelijk toegestaan is Hydronexus B.V. (Ritjes.com) niet aansprakelijk voor enige schade, letsel, diefstal, verduistering, verlies, vertraging, annulering (no-show), onjuiste gebruikersinformatie of storingen en dataverlies in de testomgeving.</p>
        <p>Indien Hydronexus B.V. ondanks het voorgaande toch aansprakelijk mocht zijn voor directe schade door een aan haar toerekenbare tekortkoming tijdens deze kosteloze testfase, is die aansprakelijkheid beperkt tot maximaal € 100 per gebeurtenis. Niets in deze voorwaarden beperkt aansprakelijkheid bij opzet of bewuste roekeloosheid, of aansprakelijkheid die op grond van dwingend recht niet mag worden uitgesloten.</p>
        <p><strong>Vrijwaring:</strong> Je vrijwaart Hydronexus B.V. (Ritjes.com) voor alle aanspraken van derden, schade, kosten en bestuursrechtelijke boetes (waaronder boetes van toezichthouders zoals ILT of NIWO) die voortvloeien uit jouw gebruik van het platform in strijd met deze voorwaarden of toepasselijke wet- en regelgeving.</p>

        <h2>9. Misbruik melden, maatregelen en bezwaar</h2>
        <p>Vermoed je een illegaal, onveilig of misleidend verzoek of misbruik door een gebruiker? Meld dit direct via <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a> (onder vermelding van de link naar het verzoek).</p>
        <p>Ritjes.com mag verzoeken verwijderen of een account tijdelijk opschorten of definitief blokkeren wanneer dat nodig is om het platform veilig te houden of bij een (vermoeden van) overtreding van deze voorwaarden of de wet (zoals illegaal taxivervoer, ontbrekende vergunningen of fraude). Waar mogelijk informeren we de betrokken gebruiker over de reden van de maatregel. Ben je het niet eens met een maatregel, dan kun je binnen 14 dagen gemotiveerd bezwaar maken via <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>.</p>

        <h2>10. Wijzigingen, contact en toepasselijk recht</h2>
        <p>We kunnen deze gebruiksvoorwaarden aanpassen. Bij belangrijke wijzigingen informeren we gebruikers vooraf via de website of e-mail. De meest actuele versie staat altijd op deze pagina.</p>
        <p>Vragen of klachten kun je sturen naar <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>. Op deze voorwaarden is Nederlands recht van toepassing. Geschillen met zakelijke gebruikers worden uitsluitend voorgelegd aan de bevoegde rechter van Rechtbank Midden-Nederland (locatie Utrecht). Voor consumenten blijven dwingende wettelijke regels over de bevoegde rechter onverminderd gelden.</p>

        <p>Lees ook onze <Link href="/privacyverklaring">privacyverklaring</Link>, ons <Link href="/cookiebeleid">cookiebeleid</Link> en de <Link href="/disclaimer">disclaimer</Link>.</p>
      </main>
    </>
  );
}
