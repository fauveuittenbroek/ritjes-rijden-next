import type { Metadata } from "next";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";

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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <body>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
