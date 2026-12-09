"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function parseAmount(value: string): number | null | "invalid" {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.includes(",")
    ? trimmed.replace(/\./g, "").replace(",", ".")
    : trimmed;
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : "invalid";
}

export function InlinePriceForm({
  requestId,
  initialReward,
}: {
  requestId: string;
  initialReward: number | null;
}) {
  const [client] = useState(() => createClient());
  const router = useRouter();
  const [price, setPrice] = useState(initialReward != null ? initialReward.toFixed(2).replace(".", ",") : "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const amount = parseAmount(price);
    if (amount === "invalid" || (amount !== null && (amount < 0 || amount > 10000))) {
      setError("Vul een bedrag tussen € 0 en € 10.000 in.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: updateError } = await client.rpc("update_request_reward", {
        _id: requestId,
        _reward: amount,
      });
      if (updateError) {
        setError("De vergoeding aanpassen is mislukt. Probeer het opnieuw.");
        return;
      }
      setMessage("Vergoeding opgeslagen.");
      router.refresh();
    } catch {
      setError("De vergoeding aanpassen is mislukt. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="inline-price-form" onSubmit={submit}>
      <label htmlFor={`price-${requestId}`}>Vergoeding aanpassen</label>
      <div className="inline-price-row">
        <span className="inline-price-prefix">€</span>
        <input
          id={`price-${requestId}`}
          type="text"
          inputMode="decimal"
          placeholder="Bijv. 15,00"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <button type="submit" className="button-secondary" disabled={busy}>
          {busy ? "Opslaan..." : "Opslaan"}
        </button>
      </div>
      {error && <p className="inline-price-error" role="alert">{error}</p>}
      {message && <p className="inline-price-message" role="status">{message}</p>}
    </form>
  );
}
