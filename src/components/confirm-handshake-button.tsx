"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ConfirmHandshakeButton({ token, requestId }: { token: string; requestId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/handshakes/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === "string" ? data.error : "Bevestigen is niet gelukt.");
        return;
      }
      router.replace(`/rides/${requestId}`);
      router.refresh();
    } catch {
      setError("Bevestigen is niet gelukt. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="handshake-confirm">
      <button type="button" className="button-primary" onClick={confirm} disabled={busy}>
        {busy ? "Bezig…" : "Bevestig overdracht"}
      </button>
      {error && <p className="handshake-error" role="alert">{error}</p>}
    </div>
  );
}
