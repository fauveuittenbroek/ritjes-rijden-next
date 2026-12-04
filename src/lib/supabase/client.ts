import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const hostname = typeof window === "undefined" ? "" : window.location.hostname;
  const isRitjesDomain = hostname === "ritjes.com" || hostname === "www.ritjes.com" || hostname.endsWith(".ritjes.com");

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      ...(isRitjesDomain
        ? {
            cookieOptions: {
              domain: ".ritjes.com",
              path: "/",
              sameSite: "lax" as const,
              secure: true,
            },
          }
        : {}),
      auth: {
        detectSessionInUrl: false,
      },
    },
  );
}
