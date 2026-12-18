import type { Metadata } from "next";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { getSiteAccess } from "@/lib/access";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.NODE_ENV === "production" ? "https://www.ritjes.com" : "http://localhost:3000"),
  ),
  title: {
    default: "Ritjes.com · Lokaal vervoer door mensen onderling",
    template: "%s · Ritjes.com",
  },
  description: "Plaats een vervoersverzoek voor spullen of personen, of help iemand onderweg.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const access = await getSiteAccess();
  const showTestBanner = Boolean(access.userId && access.isTester && access.constructionMode);

  return (
    <html lang="nl">
      <body>
        {showTestBanner && (
          <div className="test-phase-banner" role="note">
            <strong>Besloten testfase:</strong> Je gebruikt een vroege testversie van Ritjes.com. Deelname is gratis en op eigen risico (alleen voor kleinschalige verzoeken onderling; geen spullen boven € 250).
          </div>
        )}
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
