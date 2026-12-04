"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";

type Role = "creator" | "claimer";

type QrState = {
  step: "pickup" | "delivery";
  url: string;
  expiresAt: string;
};

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
}

export function HandshakePanel({
  requestId,
  role,
  pickupConfirmedAt,
  deliveryConfirmedAt,
}: {
  requestId: string;
  role: Role;
  pickupConfirmedAt: string | null;
  deliveryConfirmedAt: string | null;
}) {
  const [qr, setQr] = useState<QrState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  if (deliveryConfirmedAt) {
    return (
      <div className="handshake-panel handshake-done">
        <h3>Overdracht bevestigd</h3>
        <p>Opgehaald en afgeleverd. De rit is afgerond.</p>
      </div>
    );
  }

  const step: "pickup" | "delivery" = pickupConfirmedAt ? "delivery" : "pickup";
  const canShow = (step === "pickup" && role === "creator") || (step === "delivery" && role === "claimer");

  async function createCode() {
    if (busy) return;
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const response = await fetch(`/api/rides/${requestId}/handshakes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.token !== "string") throw new Error();
      const url = `${window.location.origin}/rides/${requestId}/confirm?token=${encodeURIComponent(data.token)}`;
      setQr({ step, url, expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : "" });
    } catch {
      setError("De QR-code maken is niet gelukt. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!qr) return;
    try {
      await navigator.clipboard.writeText(qr.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="handshake-panel">
      <h3>{step === "pickup" ? "Ophalen bevestigen" : "Afleveren bevestigen"}</h3>

      {pickupConfirmedAt && !deliveryConfirmedAt && (
        <p className="handshake-status">Ophalen bevestigd. Nu alleen nog de aflevering.</p>
      )}

      {canShow ? (
        <>
          <p>
            {step === "pickup"
              ? "Laat deze QR-code zien aan de rijder bij het ophalen. De rijder scant hem met de telefooncamera."
              : "Laat deze QR-code zien aan de plaatser bij het afleveren. De plaatser scant hem met de telefooncamera."}
          </p>

          {qr && qr.step === step ? (
            <div className="handshake-qr">
              <QRCodeSVG value={qr.url} size={220} marginSize={2} />
              <p className="handshake-expiry">
                Geldig tot {formatTime(qr.expiresAt)}. Daarna kun je een nieuwe code maken.
              </p>
              <div className="handshake-actions">
                <button type="button" className="button-secondary" onClick={copyLink}>
                  {copied ? "Link gekopieerd" : "Kopieer link"}
                </button>
                <button type="button" className="button-primary" onClick={createCode} disabled={busy}>
                  {busy ? "Bezig…" : "Nieuwe code"}
                </button>
              </div>
              <details className="handshake-link">
                <summary>Link naar bevestigingspagina</summary>
                <a href={qr.url}>{qr.url}</a>
              </details>
            </div>
          ) : (
            <button type="button" className="button-primary" onClick={createCode} disabled={busy}>
              {busy ? "Bezig…" : step === "pickup" ? "Toon ophaalcode" : "Toon aflevercode"}
            </button>
          )}
        </>
      ) : (
        <p className="handshake-instruction">
          {step === "pickup"
            ? "De plaatser toont de ophaalcode. Scan die met je telefooncamera en bevestig daarna in de app."
            : "De rijder toont de aflevercode. Scan die met je telefooncamera en bevestig daarna in de app."}
        </p>
      )}

      {error && <p className="handshake-error" role="alert">{error}</p>}
    </div>
  );
}
