"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function UnblockButton({ userId }: { userId: string }) {
  const [client] = useState(() => createClient());
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function unblock() {
    if (busy) return;
    setBusy(true);
    const { error } = await client.rpc("unblock_user", { _user_id: userId });
    setBusy(false);
    if (!error) router.refresh();
  }

  return <button type="button" className="button-secondary" onClick={unblock} disabled={busy}>{busy ? "Bezig..." : "Deblokkeren"}</button>;
}
