"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RideAlertForm({
  place,
  initialEnabled,
  initialRadius,
  initialEmailNotifications,
}: {
  place: string;
  initialEnabled: boolean;
  initialRadius: number;
  initialEmailNotifications: boolean;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [radiusKm, setRadiusKm] = useState(initialRadius);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const emailNotifications = initialEmailNotifications;
  const trimmedPlace = place.trim();
  const canUse = emailNotifications && trimmedPlace.length >= 2;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/ride-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: canUse && enabled, place: trimmedPlace, radiusKm }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setMessage(
          data?.error === "place_not_found"
            ? "We konden deze plaats niet vinden. Pas je woonplaats aan bij Contactgegevens."
            : "Opslaan is mislukt. Probeer het opnieuw.",
        );
        return;
      }
      setMessage(enabled && canUse ? "Buurtmeldingen staan aan." : "Buurtmeldingen staan uit.");
      router.refresh();
    } catch {
      setMessage("Opslaan is mislukt. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {!emailNotifications && (
        <p className="account-muted">
          Zet eerst e-mailmeldingen aan bij Contactgegevens om buurtmeldingen te kunnen gebruiken.
        </p>
      )}
      {emailNotifications && trimmedPlace.length < 2 && (
        <p className="account-muted">
          Vul eerst je woonplaats in bij Contactgegevens om buurtmeldingen te kunnen gebruiken.
        </p>
      )}
      <div className="account-alert-options">
        <label className="account-checkbox" htmlFor="profile-ride-alerts">
          <input
            id="profile-ride-alerts"
            type="checkbox"
            checked={enabled && canUse}
            disabled={!canUse}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          <span>
            Mail me bij nieuwe ritjes in de buurt van {trimmedPlace ? trimmedPlace : "mijn woonplaats"}.
          </span>
        </label>
        {enabled && canUse && (
          <label className="account-alert-radius" htmlFor="profile-alert-radius">
            <span>Afstand</span>
            <select
              id="profile-alert-radius"
              value={radiusKm}
              onChange={(event) => setRadiusKm(Number(event.target.value))}
            >
              <option value={5}>5 km</option>
              <option value={10}>10 km</option>
              <option value={15}>15 km</option>
              <option value={25}>25 km</option>
              <option value={50}>50 km</option>
              <option value={75}>75 km</option>
            </select>
          </label>
        )}
        <p className="account-alert-hint">
          Spoedritjes krijg je direct, de rest ontvang je één keer per dag. De melding gebruikt je woonplaats.
        </p>
      </div>
      <button type="submit" disabled={busy}>{busy ? "Opslaan..." : "Meldingen opslaan"}</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
