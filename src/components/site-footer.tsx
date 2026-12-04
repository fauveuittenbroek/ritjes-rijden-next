import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <Link href="/" className="site-footer-brand">Ritjes.com</Link>
          <p>Lokaal vervoer door mensen onderling. Bekijk ritjes, plaats een verzoek of help iemand onderweg.</p>
        </div>
        <nav aria-label="Juridische informatie">
          <Link href="/voorwaarden">Gebruiksvoorwaarden</Link>
          <Link href="/privacyverklaring">Privacybeleid</Link>
          <Link href="/cookiebeleid">Cookiebeleid</Link>
          <Link href="/disclaimer">Disclaimer</Link>
        </nav>
        <div className="site-footer-bottom">
          <span>© 2026 Ritjes.com · Julianalaan 18, 3626 AM Nieuwer Ter Aa</span>
          <a href="mailto:welkom@ritjes.com">welkom@ritjes.com</a>
        </div>
      </div>
    </footer>
  );
}
