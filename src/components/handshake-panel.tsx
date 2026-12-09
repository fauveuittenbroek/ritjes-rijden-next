"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";

type Role = "creator" | "claimer";

type QrState = {
  step: "pickup" | "delivery";
  url: string;
  code: string;
  expiresAt: string;
};

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
}

function formatCode(value: string): string {
  return value.replace(/(\d{3})(\d{3})/, "$1 $2");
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
  const [codeInput, setCodeInput] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [codeError, setCodeError] = useState("");
  const router = useRouter();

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
      setQr({
        step,
        url,
        code: typeof data.code === "string" ? data.code : "",
        expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : "",
      });
    } catch {
      setError("De QR-code maken is niet gelukt. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirming) return;
    const code = codeInput.replace(/\D/g, "");
    if (code.length !== 6) {
      setCodeError("Vul de 6-cijferige code in.");
      return;
    }
    setConfirming(true);
    setCodeError("");
    try {
      const response = await fetch(`/api/rides/${requestId}/handshakes/confirm-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step, code }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setCodeError(typeof data.error === "string" ? data.error : "Bevestigen is niet gelukt.");
        return;
      }
      router.replace(`/rides/${requestId}`);
      router.refresh();
    } catch {
      setCodeError("Bevestigen is niet gelukt. Probeer het opnieuw.");
    } finally {
      setConfirming(false);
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
              ? "Laat deze QR-code of de 6-cijferige code zien aan de rijder bij het ophalen."
              : "Laat deze QR-code of de 6-cijferige code zien aan de plaatser bij het afleveren."}
          </p>

          {qr && qr.step === step ? (
            <div className="handshake-qr">
              <QRCodeSVG value={qr.url} size={220} marginSize={2} />
              {qr.code && (
                <div className="handshake-code">
                  <span>Of geef deze code door</span>
                  <strong>{formatCode(qr.code)}</strong>
                </div>
              )}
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
        <div className="handshake-code-entry">
          <p className="handshake-instruction">
            {step === "pickup"
              ? "Vraag de plaatser om de ophaalcode of QR. Je kunt de 6-cijferige code hieronder invoeren."
              : "Vraag de rijder om de aflevercode of QR. Je kunt de 6-cijferige code hieronder invoeren."}
          </p>
          <form className="handshake-code-form" onSubmit={submitCode}>
            <label htmlFor={`handshake-code-${requestId}`}>Voer de 6-cijferige code in</label>
            <div className="handshake-code-row">
              <input
                id={`handshake-code-${requestId}`}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="123456"
                value={codeInput}
                onChange={(event) => setCodeInput(event.target.value.replace(/\D/g, "").slice(0, 6))}
              />
              <button type="submit" className="button-primary" disabled={confirming}>
                {confirming ? "Bezig…" : "Bevestig code"}
              </button>
            </div>
            {codeError && <p className="handshake-error" role="alert">{codeError}</p>}
          </form>
        </div>
      )}

      {error && <p className="handshake-error" role="alert">{error}</p>}
    </div>
  );
}
