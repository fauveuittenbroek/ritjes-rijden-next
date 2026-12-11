import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <Link href="/" className="site-footer-brand">Ritjes.com</Link>
          <p>Lokaal vervoer door mensen onderling. Bekijk ritjes, plaats een verzoek of help iemand onderweg.</p>
        </div>
        <div className="site-footer-bottom">
          <span>© 2026 Ritjes.com</span>
          <nav aria-label="Juridische informatie">
            <Link href="/voorwaarden">Gebruiksvoorwaarden</Link>
            <Link href="/privacyverklaring">Privacybeleid</Link>
            <Link href="/cookiebeleid">Cookiebeleid</Link>
            <Link href="/disclaimer">Disclaimer</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
