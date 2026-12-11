"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AdminReportActions({ reportId }: { reportId: string }) {
  const [client] = useState(() => createClient());
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function resolve() {
    if (busy) return;
    setBusy(true);
    const { error } = await client.rpc("admin_resolve_report", { _report_id: reportId });
    setBusy(false);
    if (!error) router.refresh();
  }

  return <button type="button" className="button-secondary" onClick={resolve} disabled={busy}>{busy ? "Bezig..." : "Afhandelen"}</button>;
}
