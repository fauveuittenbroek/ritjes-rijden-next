"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AdminRequestActions({ requestId, hidden }: { requestId: string; hidden: boolean }) {
  const [client] = useState(() => createClient());
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggleHidden() {
    if (busy) return;
    setBusy(true);
    setError("");
    const { error: rpcError } = await client.rpc("admin_set_request_hidden", {
      _request_id: requestId,
      _hidden: !hidden,
    });
    setBusy(false);
    if (rpcError) setError("Mislukt.");
    else router.refresh();
  }

  async function remove() {
    if (busy) return;
    if (!window.confirm("Dit ritje definitief verwijderen?")) return;
    setBusy(true);
    setError("");
    const { error: rpcError } = await client.rpc("admin_delete_request", { _request_id: requestId });
    setBusy(false);
    if (rpcError) setError("Mislukt.");
    else router.refresh();
  }

  return (
    <div className="admin-row-actions">
      <button type="button" className="button-secondary" onClick={toggleHidden} disabled={busy}>
        {hidden ? "Tonen" : "Verbergen"}
      </button>
      <button type="button" className="report-block-button" onClick={remove} disabled={busy}>Verwijderen</button>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
