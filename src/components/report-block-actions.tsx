"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function ReportBlockActions({ requestId, creatorId }: { requestId: string; creatorId: string }) {
  const [client] = useState(() => createClient());
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function report() {
    if (busy) return;
    const reason = window.prompt("Waarom rapporteer je dit ritje?");
    if (!reason || reason.trim().length < 3) return;
    setBusy(true);
    setMessage("");
    const { data, error } = await client.rpc("report_request", { _request_id: requestId, _reason: reason.trim() });
    setBusy(false);
    if (error) return setMessage("Rapporteren is niet gelukt. Probeer het opnieuw.");
    setMessage(data === "duplicate" ? "Je had dit ritje al gerapporteerd." : "Bedankt. We kijken ernaar.");
  }

  async function block() {
    if (busy) return;
    if (!window.confirm("Deze gebruiker blokkeren? Je ziet zijn of haar ritjes niet meer in je overzicht.")) return;
    setBusy(true);
    setMessage("");
    const { error } = await client.rpc("block_user", { _user_id: creatorId });
    setBusy(false);
    if (error) return setMessage("Blokkeren is niet gelukt. Probeer het opnieuw.");
    router.push("/feed");
  }

  return (
    <section className="rdp-card report-block-actions">
      <span className="rdp-eyebrow">Veiligheid</span>
      <h2>Iets klopt niet?</h2>
      <p>Rapporteer het ritje of blokkeer de plaatser. Je kunt dit later ongedaan maken.</p>
      <div className="report-block-buttons">
        <button type="button" className="button-secondary" onClick={report} disabled={busy}>Rapporteer rit</button>
        <button type="button" className="report-block-button" onClick={block} disabled={busy}>Blokkeer plaatser</button>
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
