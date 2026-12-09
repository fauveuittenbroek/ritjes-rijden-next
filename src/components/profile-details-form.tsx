"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function ProfileDetailsForm({
  userId,
  initialPhone,
  initialWoonplaats,
}: {
  userId: string;
  initialPhone: string;
  initialWoonplaats: string;
}) {
  const [client] = useState(() => createClient());
  const router = useRouter();
  const [phone, setPhone] = useState(initialPhone);
  const [woonplaats, setWoonplaats] = useState(initialWoonplaats);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedPhone = phone.trim();
    const trimmedWoonplaats = woonplaats.trim();
    if (trimmedPhone.replace(/\D/g, "").length < 7) {
      setMessage("Vul een geldig telefoonnummer in.");
      return;
    }
    if (trimmedWoonplaats.length < 2) {
      setMessage("Vul je woonplaats in.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const { error } = await client.from("profiles").upsert(
        {
          id: userId,
          phone: trimmedPhone,
          woonplaats: trimmedWoonplaats,
        },
        { onConflict: "id" },
      );
      if (error) {
        setMessage("Opslaan is mislukt. Probeer het opnieuw.");
        return;
      }
      setMessage("Contactgegevens opgeslagen.");
      router.refresh();
    } catch {
      setMessage("Opslaan is mislukt. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="profile-phone">Telefoonnummer</label>
      <input
        id="profile-phone"
        type="tel"
        autoComplete="tel"
        maxLength={30}
        placeholder="06 12 34 56 78"
        required
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
      />
      <label htmlFor="profile-woonplaats">Woonplaats</label>
      <input
        id="profile-woonplaats"
        type="text"
        autoComplete="address-level2"
        maxLength={100}
        placeholder="Bijv. Nieuwer Ter Aa"
        required
        value={woonplaats}
        onChange={(event) => setWoonplaats(event.target.value)}
      />
      <button type="submit" disabled={busy}>{busy ? "Opslaan..." : "Contactgegevens opslaan"}</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
