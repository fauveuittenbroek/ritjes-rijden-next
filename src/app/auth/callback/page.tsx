"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/feed";
  return value;
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const [client] = useState(() => createClient());
  const started = useRef(false);
  const [message, setMessage] = useState("Bezig met inloggen…");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function finish() {
      const params = new URLSearchParams(window.location.search);
      if (params.has("error")) {
        router.replace("/login?error=auth&reason=provider");
        return;
      }

      const code = params.get("code");
      if (!code) {
        router.replace("/login?error=auth&reason=missing_code");
        return;
      }

      const { error } = await client.auth.exchangeCodeForSession(code);
      if (error) {
        const errorCode = typeof (error as { code?: unknown }).code === "string" ? (error as { code: string }).code : "";
        console.error("OAuth code exchange failed", { name: error.name, code: errorCode });
        const reason = /verifier|flow_state|pkce/i.test(`${errorCode} ${error.message}`) ? "session" : "exchange";
        const detail = encodeURIComponent(errorCode || error.name || "unknown");
        router.replace(`/login?error=auth&reason=${reason}&detail=${detail}`);
        return;
      }

      setMessage("Je bent ingelogd. Even doorsturen…");
      router.replace(safeNext(params.get("next")));
      router.refresh();
    }

    finish().catch(() => {
      router.replace("/login?error=auth&reason=exchange");
    });
  }, [client, router]);

  return (
    <main className="auth-callback">
      <div className="auth-callback-card">
        <Link href="/" aria-label="Ritjes.com homepage">
          <Image src="/Ritjes_logo.jpeg" alt="Ritjes.com" width={240} height={160} className="auth-callback-logo" priority />
        </Link>
        <p role="status">{message}</p>
        <p className="auth-callback-help">
          Duurt dit te lang? <Link href="/login">Ga naar inloggen</Link>.
        </p>
      </div>
    </main>
  );
}
