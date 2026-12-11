"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { normalizeNlMobile } from "@/lib/phone";

export function ProfileDetailsForm({
  userId,
  initialPhone,
  initialWoonplaats,
  initialEmailNotifications,
}: {
  userId: string;
  initialPhone: string;
  initialWoonplaats: string;
  initialEmailNotifications: boolean;
}) {
  const [client] = useState(() => createClient());
  const router = useRouter();
  const [phone, setPhone] = useState(initialPhone);
  const [woonplaats, setWoonplaats] = useState(initialWoonplaats);
  const [emailNotifications, setEmailNotifications] = useState(initialEmailNotifications);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedPhone = phone.trim();
    const normalizedPhone = normalizeNlMobile(trimmedPhone);
    const trimmedWoonplaats = woonplaats.trim();
    if (!normalizedPhone) {
      setMessage("Vul een geldig Nederlands mobiel nummer in, bijvoorbeeld 6 12 34 56 78.");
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
          phone: normalizedPhone,
          woonplaats: trimmedWoonplaats,
          email_notifications: emailNotifications,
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
      <label htmlFor="profile-phone">Mobiel nummer (voor WhatsApp)</label>
      <div className="phone-input-group">
        <span className="phone-prefix"><span className="phone-flag" aria-hidden="true" /> +31</span>
        <input
          id="profile-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          maxLength={14}
          placeholder="6 12 34 56 78"
          required
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </div>
      <p className="phone-input-hint">Alleen een Nederlands mobiel nummer. Spaties en streepjes mogen.</p>
      <label className="account-checkbox" htmlFor="profile-email-notifications">
        <input
          id="profile-email-notifications"
          type="checkbox"
          checked={emailNotifications}
          onChange={(event) => setEmailNotifications(event.target.checked)}
        />
        <span>E-mailmeldingen ontvangen over je ritjes en matches.</span>
      </label>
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
