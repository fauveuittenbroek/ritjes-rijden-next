"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function AccountEmailForm({ initialEmail }: { initialEmail: string }) {
  const [client] = useState(() => createClient());
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!email.trim() || email.trim() === initialEmail) {
      setMessage("Vul een nieuw e-mailadres in.");
      return;
    }
    setBusy(true);
    setMessage("");
    const { error } = await client.auth.updateUser({ email: email.trim() });
    setBusy(false);
    setMessage(error ? "Wijzigen is mislukt. Probeer het opnieuw." : "Check je nieuwe inbox om het adres te bevestigen.");
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="account-email">E-mailadres</label>
      <input
        id="account-email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <button type="submit" disabled={busy}>{busy ? "Opslaan..." : "E-mailadres wijzigen"}</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
