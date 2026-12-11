"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function DeleteAccountButton() {
  const [client] = useState(() => createClient());
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (busy) return;
    if (!window.confirm("Weet je zeker dat je je account wilt verwijderen? Je geplaatste en geaccepteerde ritten worden verwijderd. Dit kan niet ongedaan worden gemaakt.")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/delete", { method: "POST" });
      if (!response.ok) throw new Error();
      await client.auth.signOut();
      router.replace("/");
      router.refresh();
    } catch {
      setError("Verwijderen is niet gelukt. Neem contact op via welkom@ritjes.com.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="account-delete-button" onClick={remove} disabled={busy}>
        {busy ? "Bezig..." : "Account verwijderen"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
