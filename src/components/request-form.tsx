"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useFeatureAuth } from "@/components/feature-auth";
import { AddressAutocomplete } from "@/components/address-autocomplete";
import type { RequestFormInitial } from "@/components/request-form-types";
import { formatRewardLabel } from "@/lib/reward";

type RequestType = "goederen" | "personen";

function parseReward(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.includes(",")
    ? trimmed.replace(/\./g, "").replace(",", ".")
    : trimmed;
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}

const MAX_PHOTO_EDGE = 1600;
const PHOTO_QUALITY = 0.8;

function parseScheduledAt(dateValue: string): { scheduledAt: string | null; error: string | null } {
  const date = dateValue.trim();
  if (!date) return { scheduledAt: null, error: null };

  const isoDate = date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dutchDate = date.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  const year = Number(isoDate?.[1] ?? dutchDate?.[3]);
  const month = Number(isoDate?.[2] ?? dutchDate?.[2]);
  const day = Number(isoDate?.[3] ?? dutchDate?.[1]);
  if (!year || !month || !day) {
    return { scheduledAt: null, error: "Vul een geldige datum in als dd-mm-jjjj." };
  }

  const scheduled = new Date(year, month - 1, day, 12, 0, 0);
  if (
    scheduled.getFullYear() !== year || scheduled.getMonth() !== month - 1 ||
    scheduled.getDate() !== day
  ) {
    return { scheduledAt: null, error: "Vul een geldige datum in." };
  }

  return { scheduledAt: scheduled.toISOString(), error: null };
}

function formatScheduledDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10).split("-").reverse().join("-");
}

function toDateInputValue(value: string | null): string {
  if (!value) return "";
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", PHOTO_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    const name = `${file.name.replace(/\.[^.]+$/, "")}.jpg`;
    return new File([blob], name, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function RequestForm({
  initial,
  requestId,
  onSubmitRequest,
}: {
  initial?: RequestFormInitial;
  requestId?: string;
  onSubmitRequest?: (request: Record<string, unknown>) => Promise<{ error: string | null }>;
}) {
  const { client, userId, loading: authLoading, error: authError } = useFeatureAuth();
  const router = useRouter();

  const scheduledInitial = formatScheduledDate(initial?.scheduledAt ?? null);
  const [type, setType] = useState<RequestType>(initial?.type ?? "goederen");
  const [item, setItem] = useState(initial?.itemDescription ?? "");
  const [numPeople, setNumPeople] = useState(initial?.numPeople != null ? String(initial.numPeople) : "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [note, setNote] = useState(initial?.note ?? "");
  const [deadline, setDeadline] = useState(toDateInputValue(initial?.deadline ?? null));
  const [rideDate, setRideDate] = useState(scheduledInitial);
  const datePickerRef = useRef<HTMLInputElement>(null);
  const [origin, setOrigin] = useState(initial?.vertrekplaats ?? "");
  const [destination, setDestination] = useState(initial?.bestemming ?? "");
  const [pickup, setPickup] = useState(initial?.ophaaladres ?? "");
  const [delivery, setDelivery] = useState(initial?.afleveradres ?? "");
  const [pickupValid, setPickupValid] = useState(Boolean(initial?.ophaaladres));
  const [deliveryValid, setDeliveryValid] = useState(Boolean(initial?.afleveradres));
  const [by, setBy] = useState(initial?.contactName ?? "");
  const [price, setPrice] = useState(initial?.reward != null ? String(initial.reward) : "");
  const [urgent, setUrgent] = useState(Boolean(initial?.isUrgent));
  const [busy, setBusy] = useState(false);
  const [profileNameLoading, setProfileNameLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    let active = true;
    async function loadProfileName() {
      try {
        const { data } = await client.from("profiles").select("display_name").eq("id", userId).maybeSingle();
        if (!active) return;
        const displayName = typeof data?.display_name === "string" ? data.display_name.trim() : "";
        if (displayName) setBy(displayName);
        else if (initial?.contactName) setBy(initial.contactName);
      } catch {
        if (active && initial?.contactName) setBy(initial.contactName);
      } finally {
        if (active) setProfileNameLoading(false);
      }
    }
    loadProfileName();
    return () => { active = false; };
  }, [client, userId, initial?.contactName]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !userId) return;
    setError("");

    if (!origin.trim() || !destination.trim()) {
      setError("Vul een vertrekplaats en bestemming in.");
      return;
    }
    if (type === "goederen" && !item.trim()) {
      setError("Vul in wat er vervoerd moet worden.");
      return;
    }
    if (type === "personen" && (!numPeople || Number(numPeople) < 1)) {
      setError("Vul het aantal personen in.");
      return;
    }
    if (!by.trim()) {
      setError("Vul je voornaam of weergavenaam in.");
      return;
    }
    if (pickup.trim() && !pickupValid) {
      setError("Kies het exacte ophaaladres uit de suggesties.");
      return;
    }
    if (delivery.trim() && !deliveryValid) {
      setError("Kies het exacte afleveradres uit de suggesties.");
      return;
    }

    const reward = parseReward(price);
    if (price.trim() && (reward === null || reward < 0 || reward > 10000)) {
      setError("Vul een geldige vergoeding in tussen € 0 en € 10.000.");
      return;
    }

    const schedule = type === "personen"
      ? parseScheduledAt(rideDate)
      : { scheduledAt: null, error: null };
    if (schedule.error) {
      setError(schedule.error);
      return;
    }
    const scheduledAt = schedule.scheduledAt;

    setBusy(true);
    try {
      const { data: nameAvailable } = await client.rpc("display_name_available", { _name: by.trim() });
      if (nameAvailable === false) {
        setError("Deze weergavenaam is al in gebruik. Kies een andere naam.");
        setBusy(false);
        return;
      }

      const { error: profileError } = await client.from("profiles").upsert(
        { id: userId, display_name: by.trim() },
        { onConflict: "id" },
      );
      if (profileError) {
        setError(
          profileError.code === "23505"
            ? "Deze weergavenaam is al in gebruik. Kies een andere naam."
            : "Je weergavenaam opslaan is mislukt. Probeer het opnieuw.",
        );
        setBusy(false);
        return;
      }

      const isEditing = Boolean(requestId && initial);
      let photoPath: string | null = isEditing ? initial?.photoPath ?? null : null;
      if (photo) {
        const upload = await compressImage(photo);
        const safeName = upload.name.replace(/[^\w.-]/g, "_");
        const path = `${userId}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await client.storage
          .from("request-photos")
          .upload(path, upload, { contentType: upload.type || "image/jpeg" });
        if (uploadError) {
          setError("De foto uploaden is mislukt. Probeer het opnieuw.");
          setBusy(false);
          return;
        }
        photoPath = path;
      }

      const requestPayload: Record<string, unknown> = {
        type,
        item_description: type === "goederen" ? item.trim() : null,
        num_people: type === "personen" ? Number(numPeople) : null,
        note: note.trim() || null,
        vertrekplaats: origin.trim(),
        bestemming: destination.trim(),
        ophaaladres: pickup.trim() || null,
        afleveradres: delivery.trim() || null,
        reward,
        contact_name: by.trim() || null,
        scheduled_at: type === "personen" ? scheduledAt : null,
        deadline_date: type === "goederen" ? deadline || null : null,
        photo_path: photoPath,
        is_urgent: urgent,
      };

      if (isEditing) {
        const { error: saveError } = onSubmitRequest
          ? await onSubmitRequest(requestPayload)
          : { error: "Het verzoek wijzigen is mislukt. Probeer het opnieuw." };
        if (saveError) {
          setError(saveError);
          setBusy(false);
          return;
        }
        await Promise.allSettled([
          fetch(`/api/requests/${requestId}/route-map`, { method: "POST" }),
          fetch(`/api/requests/${requestId}/notify-region`, { method: "POST" }),
        ]);
        router.push(`/rides/${requestId}`);
        return;
      }

      const { data, error: rpcError } = await client.rpc("create_request", {
        p_request: requestPayload,
        p_circle_ids: [],
      });

      if (rpcError || !data) {
        setError("Het verzoek plaatsen is mislukt. Probeer het opnieuw.");
        setBusy(false);
        return;
      }

      const created = data as { id: string };
      await Promise.allSettled([
        fetch(`/api/requests/${created.id}/route-map`, { method: "POST" }),
        fetch(`/api/requests/${created.id}/notify-admin`, { method: "POST" }),
        fetch(`/api/requests/${created.id}/notify-region`, { method: "POST" }),
      ]);
      router.push(`/rides/${created.id}`);
    } catch {
      setError("Het verzoek plaatsen is mislukt. Probeer het opnieuw.");
      setBusy(false);
    }
  }

  if (authError) return <p role="alert">{authError}</p>;
  if (authLoading || !userId) return <p>Laden…</p>;

  return (
    <form className="request-form" onSubmit={submit}>
      <div className="form-card">
        <div className="form-card-head">
          <span className="form-step">1</span>
          <div>
            <h2>Soort verzoek</h2>
            <p>Wat moet er vervoerd worden?</p>
          </div>
        </div>
        <div className="type-grid">
          <button
            type="button"
            className="type-card"
            aria-pressed={type === "goederen"}
            disabled={Boolean(requestId)}
            onClick={() => setType("goederen")}
          >
            <span aria-hidden="true">📦</span>
            <strong>Spullen</strong>
            <span>meenemen</span>
          </button>
          <button
            type="button"
            className="type-card"
            aria-pressed={type === "personen"}
            disabled={Boolean(requestId)}
            onClick={() => setType("personen")}
          >
            <span aria-hidden="true">🧑‍🤝‍🧑</span>
            <strong>Personen</strong>
            <span>rijden</span>
          </button>
        </div>
      </div>

      <div className="form-card">
        <div className="form-card-head">
          <span className="form-step">2</span>
          <div>
            <h2>{type === "goederen" ? "Je spullen" : "Je rit"}</h2>
            <p>{type === "goederen" ? "Vertel wat er mee moet." : "Met hoeveel personen en op welke datum?"}</p>
          </div>
        </div>
        {type === "goederen" ? (
          <>
            <label htmlFor="request-item">Wat wil je vervoeren?</label>
            <input id="request-item" value={item} onChange={(event) => setItem(event.target.value)} required />

            <label htmlFor="request-photo">Foto</label>
            <input
              id="request-photo"
              type="file"
              accept="image/*"
              onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
            />

            <label htmlFor="request-note">Instructies</label>
            <textarea
              id="request-note"
              rows={3}
              placeholder="Bijv. breekbaar, afmetingen, tijdstip..."
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />

            <label htmlFor="request-deadline">Moet dit voor een specifieke datum opgehaald zijn? (Optioneel)</label>
            <input
              id="request-deadline"
              type="date"
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
            />
          </>
        ) : (
          <>
            <label htmlFor="request-people">Aantal personen</label>
            <input
              id="request-people"
              type="number"
              min={1}
              step={1}
              placeholder="Bijv. 2"
              value={numPeople}
              onChange={(event) => setNumPeople(event.target.value)}
              required
            />

            <label htmlFor="request-ride-date">Datum (optioneel)</label>
            <div className="date-input-wrap">
              <input
                id="request-ride-date"
                type="text"
                inputMode="numeric"
                aria-label="Datum (dd-mm-jjjj)"
                placeholder="dd-mm-jjjj"
                autoComplete="off"
                value={rideDate}
                onChange={(event) => setRideDate(event.target.value)}
              />
              <button
                type="button"
                className="calendar-button"
                aria-label="Kies een datum uit de kalender"
                onClick={() => {
                  const picker = datePickerRef.current;
                  if (!picker) return;
                  if (typeof picker.showPicker === "function") picker.showPicker();
                  else picker.click();
                }}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M16 3v4M8 3v4M3 11h18" />
                </svg>
              </button>
              <input
                ref={datePickerRef}
                type="date"
                className="calendar-input"
                tabIndex={-1}
                aria-hidden="true"
                value={/^\d{2}-\d{2}-\d{4}$/.test(rideDate) ? rideDate.split("-").reverse().join("-") : ""}
                onChange={(event) => {
                  const [year, month, day] = event.target.value.split("-");
                  if (year && month && day) setRideDate(`${day}-${month}-${year}`);
                }}
              />
            </div>
            <p className="request-date-hint">Een tijdstip spreek je onderling af.</p>

            <label htmlFor="request-note">Extra opmerking / gegevens</label>
            <textarea
              id="request-note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </>
        )}
      </div>

      <div className="form-card">
        <div className="form-card-head">
          <span className="form-step">3</span>
          <div>
            <h2>Route</h2>
            <p>Waar wordt het opgehaald en waar moet het naartoe?</p>
          </div>
        </div>
        <label htmlFor="request-origin">Vertrekplaats</label>
        <input
          id="request-origin"
          placeholder="bv. Utrecht"
          value={origin}
          onChange={(event) => setOrigin(event.target.value)}
          required
        />

        <label htmlFor="request-destination">Bestemming</label>
        <input
          id="request-destination"
          placeholder="bv. Amsterdam"
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
          required
        />

        <label htmlFor="request-pickup">Exacte ophaaladres</label>
        <AddressAutocomplete
          id="request-pickup"
          value={pickup}
          placeholder="Straat, huisnummer en plaats"
          initialSelected={Boolean(initial?.ophaaladres)}
          onChange={(value, selected) => {
            setPickup(value);
            setPickupValid(selected);
          }}
        />

        <label htmlFor="request-delivery">Exacte afleveradres</label>
        <AddressAutocomplete
          id="request-delivery"
          value={delivery}
          placeholder="Straat, huisnummer en plaats"
          initialSelected={Boolean(initial?.afleveradres)}
          onChange={(value, selected) => {
            setDelivery(value);
            setDeliveryValid(selected);
          }}
        />
      </div>

      <div className="form-card">
        <div className="form-card-head">
          <span className="form-step">4</span>
          <div>
            <h2>Contact en vergoeding</h2>
            <p>Zo weten anderen met wie ze afspreken.</p>
          </div>
        </div>
        <label htmlFor="request-by">Voornaam of weergavenaam</label>
        <input
          id="request-by"
          placeholder="Naam die anderen zien"
          maxLength={80}
          required
          value={by}
          onChange={(event) => setBy(event.target.value)}
        />

        <label htmlFor="request-price">
          {type === "goederen" ? "Vergoeding voor het meenemen (€)" : "Vergoeding voor de rit (€)"}
        </label>
        <input
          id="request-price"
          type="text"
          inputMode="decimal"
          placeholder="Bijv. 15,00"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <p className="request-price-hint">
          {parseReward(price) !== null
            ? `Vergoeding: ${formatRewardLabel(parseReward(price)!)}`
            : "Totaalbedrag voor de hele rit. Je kunt een komma of punt gebruiken."}
        </p>

        <label className="request-urgent-toggle" htmlFor="request-urgent">
          <input
            id="request-urgent"
            type="checkbox"
            checked={urgent}
            onChange={(event) => setUrgent(event.target.checked)}
          />
          <span>
            <strong>Spoed</strong>
            <small>Alleen als het echt binnen 24 uur moet. Spoedverzoeken staan bovenaan de feed.</small>
          </span>
        </label>
      </div>

      <p className="request-groups">Je verzoek wordt openbaar geplaatst en is direct zichtbaar op de overzichtspagina.</p>

      {error && <p role="alert">{error}</p>}

      <button type="submit" className="request-submit" disabled={busy || profileNameLoading}>
        {busy ? "Bezig..." : profileNameLoading ? "Profiel laden..." : requestId ? "Wijzig verzoek" : "Plaats verzoek"}
      </button>
    </form>
  );
}
