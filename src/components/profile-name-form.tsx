"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ProfileNameForm({ userId, initialName }: { userId: string; initialName: string }) {
  const [client] = useState(() => createClient());
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const displayName = name.trim();
    if (busy || !displayName) return;
    setBusy(true);
    setMessage("");
    try {
      const { data: available } = await client.rpc("display_name_available", { _name: displayName });
      if (available === false) {
        setMessage("Deze weergavenaam is al in gebruik. Kies een andere naam.");
        return;
      }

      const { error } = await client.from("profiles").upsert(
        { id: userId, display_name: displayName },
        { onConflict: "id" },
      );
      setMessage(
        error
          ? error.code === "23505"
            ? "Deze weergavenaam is al in gebruik. Kies een andere naam."
            : "Weergavenaam opslaan is mislukt."
          : "Weergavenaam opgeslagen.",
      );
    } catch {
      setMessage("Weergavenaam opslaan is mislukt. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="profile-display-name">Voornaam of weergavenaam</label>
      <input
        id="profile-display-name"
        type="text"
        autoComplete="name"
        maxLength={80}
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <button type="submit" disabled={busy}>{busy ? "Opslaan..." : "Naam opslaan"}</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
