import Image from "next/image";
import Link from "next/link";
import { getSiteAccess } from "@/lib/access";

export async function SiteHeader({
  showAuth = true,
  hideAccount = false,
  next,
}: {
  showAuth?: boolean;
  hideAccount?: boolean;
  next?: string;
}) {
  const access = await getSiteAccess();
  const user = access.userId;
  const allowRegistration = !access.constructionMode;
  const showBrowse = !access.constructionMode || access.isTester;
  const nextQuery = next ? `next=${encodeURIComponent(next)}` : "";
  const loginHref = `/login?mode=login${nextQuery ? `&${nextQuery}` : ""}`;
  const registerHref = `/login?mode=register${nextQuery ? `&${nextQuery}` : ""}`;

  return (
    <header className="site-header">
      <Link className="site-brand" href="/">
        <Image src="/Ritjes_logo.jpeg" alt="Ritjes.com" width={220} height={140} priority />
      </Link>
      <nav className="site-nav" aria-label="Hoofdnavigatie">
        {showBrowse && <Link href="/feed" className="site-browse">Bekijk ritjes</Link>}
        {showAuth && (user ? (
          !hideAccount && <Link href="/account" className="site-auth-ghost">Mijn account</Link>
        ) : (
          <>
            <Link href={loginHref} className="site-auth-ghost">Inloggen</Link>
            {allowRegistration && <Link href={registerHref} className="site-auth-primary">Account aanmaken</Link>}
          </>
        ))}
      </nav>
    </header>
  );
}