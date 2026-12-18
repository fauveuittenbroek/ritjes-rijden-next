import { createAdminClient } from "@/lib/supabase/admin";
import { geocodePlace, type Coordinates } from "@/lib/geocode";
import { escapeHtml, sendNotificationEmail } from "@/lib/email";
import { formatRewardLabel } from "@/lib/reward";

const EARTH_RADIUS_KM = 6371;
const DIGEST_WINDOW_HOURS = 36;
const DIGEST_MAX_RIDES = 200;

type AlertRecipient = {
  user_id: string;
  email: string;
  place: string;
  lat: number;
  lon: number;
  radius_km: number;
  email_notifications: boolean;
  alert_created_at: string;
};

type RideRow = {
  id: string;
  created_by: string | null;
  type: string;
  item_description: string | null;
  num_people: number | null;
  vertrekplaats: string;
  bestemming: string;
  reward: number | string | null;
  scheduled_at: string | null;
  deadline_date: string | null;
  status: string;
  created_at: string;
  released_at?: string | null;
  is_urgent?: boolean | null;
  is_example?: boolean | null;
};

function rideOpenedAt(ride: RideRow): string {
  if (!ride.released_at) return ride.created_at;
  const created = Date.parse(ride.created_at);
  const released = Date.parse(ride.released_at);
  if (!Number.isFinite(released)) return ride.created_at;
  if (!Number.isFinite(created) || released > created) return ride.released_at;
  return ride.created_at;
}

export type RegionAlertResult = {
  sent: number;
  skipped?: string;
};

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

function baseUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ritjes.com").replace(/\/$/, "");
}

function rideUrl(id: string): string {
  return `${baseUrl()}/rides/${id}`;
}

function accountUrl(): string {
  return `${baseUrl()}/account#meldingen`;
}

function requestTitle(ride: RideRow): string {
  if (ride.type === "goederen") return ride.item_description?.trim() || "Goederen";
  const people = ride.num_people ?? 0;
  return people ? `Rit voor ${people} ${people === 1 ? "persoon" : "personen"}` : "Personenvervoer";
}

function formatRideDate(ride: RideRow): string | null {
  const raw = ride.type === "personen" ? ride.scheduled_at : ride.deadline_date;
  if (!raw) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00` : raw);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function rewardText(ride: RideRow): string {
  return ride.reward == null ? "In overleg" : formatRewardLabel(Number(ride.reward));
}

function footerHtml(place: string, radiusKm: number): string {
  return `<p style="margin:0;padding-top:16px;border-top:1px solid #e0eaf0;color:#5d7180;font-size:12px;line-height:1.5;">Je ontvangt deze mail omdat je buurtmeldingen aan hebt staan voor ${escapeHtml(place)} (binnen ${radiusKm} km). <a href="${accountUrl()}" style="color:#184868;">Aanpassen of uitzetten in je account</a>.</p>`;
}

function footerText(place: string, radiusKm: number): string {
  return `Je ontvangt deze mail omdat je buurtmeldingen aan hebt staan voor ${place} (binnen ${radiusKm} km). Aanpassen of uitzetten: ${accountUrl()}`;
}

function greeting(name: string): string {
  return name ? `Hoi ${name},` : "Hoi,";
}

function detailRows(rows: Array<[string, string]>): string {
  return rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#5d7180;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:6px 0;color:#10222f;font-weight:600;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
}

async function loadRecipients(admin: NonNullable<ReturnType<typeof createAdminClient>>): Promise<AlertRecipient[]> {
  const { data, error } = await admin.rpc("region_alert_recipients");
  if (error) {
    console.error("[region-alerts] recipients query failed", error.message);
    return [];
  }
  return (data ?? []) as AlertRecipient[];
}

async function loadDisplayNames(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  ids: string[],
): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  if (!ids.length) return names;
  const { data } = await admin.from("profiles").select("id, display_name").in("id", ids);
  for (const row of (data ?? []) as Array<{ id: string; display_name: string | null }>) {
    const name = row.display_name?.trim();
    if (name) names.set(row.id, name);
  }
  return names;
}

function urgentEmailHtml(ride: RideRow, recipient: AlertRecipient, name: string): string {
  const title = requestTitle(ride);
  const route = `${ride.vertrekplaats} → ${ride.bestemming}`;
  const date = formatRideDate(ride);
  const rows: Array<[string, string]> = [
    ["Titel", title],
    ["Route", route],
    ["Vergoeding", rewardText(ride)],
    ...(date ? [[ride.type === "personen" ? "Datum" : "Deadline", date] as [string, string]] : []),
  ];
  return [
    '<!doctype html><html><body style="margin:0;padding:0;background:#f6f9fb;font-family:Arial,Helvetica,sans-serif;color:#10222f;">',
    '<div style="padding:28px 16px;">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e0eaf0;border-radius:16px;padding:28px;">',
    '<p style="margin:0 0 8px;color:#a55a43;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Spoedritje · Ritjes.com</p>',
    '<h1 style="margin:0 0 16px;font-size:25px;line-height:1.2;">Spoedverzoek in de buurt van ' + escapeHtml(recipient.place) + "</h1>",
    `<p style="margin:0 0 12px;font-size:16px;line-height:1.5;">${escapeHtml(greeting(name))}</p>`,
    `<p style="margin:0 0 20px;font-size:16px;line-height:1.5;">Er is een spoedverzoek geplaatst binnen ${recipient.radius_km} km van ${escapeHtml(recipient.place)}.</p>`,
    `<table style="width:100%;border-collapse:collapse;font-size:15px;margin:0 0 20px;">${detailRows(rows)}</table>`,
    `<p style="margin:0 0 20px;"><a href="${rideUrl(ride.id)}" style="display:inline-block;background:#184868;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Bekijk het ritje</a></p>`,
    footerHtml(recipient.place, recipient.radius_km),
    "</div></div></body></html>",
  ].join("");
}

function urgentEmailText(ride: RideRow, recipient: AlertRecipient, name: string): string {
  const title = requestTitle(ride);
  const route = `${ride.vertrekplaats} → ${ride.bestemming}`;
  const date = formatRideDate(ride);
  return [
    "Spoedverzoek in de buurt van " + recipient.place,
    "",
    greeting(name),
    "",
    `Er is een spoedverzoek geplaatst binnen ${recipient.radius_km} km van ${recipient.place}.`,
    "",
    `Titel: ${title}`,
    `Route: ${route}`,
    `Vergoeding: ${rewardText(ride)}`,
    ...(date ? [`${ride.type === "personen" ? "Datum" : "Deadline"}: ${date}`] : []),
    "",
    `Bekijk het ritje: ${rideUrl(ride.id)}`,
    "",
    footerText(recipient.place, recipient.radius_km),
  ].join("\n");
}

function digestRideHtml(ride: RideRow): string {
  const title = requestTitle(ride);
  const date = formatRideDate(ride);
  const meta = [rewardText(ride), date].filter(Boolean).join(" · ");
  const urgentBadge = ride.is_urgent
    ? '<span style="display:inline-block;background:#2f7d72;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:3px 9px;border-radius:999px;margin-left:8px;">Spoed</span>'
    : "";
  return [
    '<div style="border:1px solid #e0eaf0;border-radius:12px;padding:16px 18px;margin:0 0 12px;">',
    `<p style="margin:0 0 4px;font-size:17px;font-weight:700;line-height:1.3;"><a href="${rideUrl(ride.id)}" style="color:#10222f;text-decoration:none;">${escapeHtml(title)}</a>${urgentBadge}</p>`,
    `<p style="margin:0 0 4px;font-size:15px;font-weight:600;color:#184868;">${escapeHtml(ride.vertrekplaats)} → ${escapeHtml(ride.bestemming)}</p>`,
    `<p style="margin:0;font-size:13px;color:#5d7180;">${escapeHtml(meta)}</p>`,
    "</div>",
  ].join("");
}

function digestEmailHtml(
  rides: RideRow[],
  recipient: AlertRecipient,
  name: string,
): string {
  const count = rides.length;
  const heading = count === 1
    ? `Nieuw ritje in de buurt van ${recipient.place}`
    : `${count} nieuwe ritjes in de buurt van ${recipient.place}`;
  return [
    '<!doctype html><html><body style="margin:0;padding:0;background:#f6f9fb;font-family:Arial,Helvetica,sans-serif;color:#10222f;">',
    '<div style="padding:28px 16px;">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e0eaf0;border-radius:16px;padding:28px;">',
    '<p style="margin:0 0 8px;color:#1f5d80;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Ritjes.com</p>',
    `<h1 style="margin:0 0 16px;font-size:25px;line-height:1.2;">${escapeHtml(heading)}</h1>`,
    `<p style="margin:0 0 12px;font-size:16px;line-height:1.5;">${escapeHtml(greeting(name))}</p>`,
    `<p style="margin:0 0 20px;font-size:16px;line-height:1.5;">Deze ritjes zijn geplaatst binnen ${recipient.radius_km} km van ${escapeHtml(recipient.place)}.</p>`,
    ...rides.map(digestRideHtml),
    `<p style="margin:16px 0 20px;"><a href="${baseUrl()}/feed" style="display:inline-block;background:#184868;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Bekijk alle ritjes</a></p>`,
    footerHtml(recipient.place, recipient.radius_km),
    "</div></div></body></html>",
  ].join("");
}

function digestEmailText(rides: RideRow[], recipient: AlertRecipient, name: string): string {
  const count = rides.length;
  const heading = count === 1
    ? `Nieuw ritje in de buurt van ${recipient.place}`
    : `${count} nieuwe ritjes in de buurt van ${recipient.place}`;
  const lines: string[] = [heading, "", greeting(name), "", `Deze ritjes zijn geplaatst binnen ${recipient.radius_km} km van ${recipient.place}.`, ""];
  for (const ride of rides) {
    const date = formatRideDate(ride);
    lines.push(`- ${requestTitle(ride)}${ride.is_urgent ? " (Spoed)" : ""}`);
    lines.push(`  ${ride.vertrekplaats} → ${ride.bestemming}`);
    lines.push(`  Vergoeding: ${rewardText(ride)}${date ? ` · ${date}` : ""}`);
    lines.push(`  ${rideUrl(ride.id)}`);
    lines.push("");
  }
  lines.push(`Bekijk alle ritjes: ${baseUrl()}/feed`);
  lines.push("");
  lines.push(footerText(recipient.place, recipient.radius_km));
  return lines.join("\n");
}

export async function sendUrgentRegionAlerts(requestId: string): Promise<RegionAlertResult> {
  try {
    const admin = createAdminClient();
    if (!admin) return { sent: 0, skipped: "not_configured" };

    const { data: ride, error } = await admin
      .from("requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle<RideRow>();
    if (error || !ride) return { sent: 0, skipped: "not_found" };
    if (ride.is_example) return { sent: 0, skipped: "example" };
    if (ride.status !== "open" || ride.is_urgent !== true) return { sent: 0, skipped: "not_urgent" };

    const origin = await geocodePlace(ride.vertrekplaats);
    if (!origin) return { sent: 0, skipped: "no_origin_coordinates" };

    const recipients = (await loadRecipients(admin)).filter(
      (recipient) =>
        recipient.user_id !== ride.created_by &&
        recipient.email_notifications !== false &&
        typeof recipient.lat === "number" &&
        typeof recipient.lon === "number" &&
        distanceKm(origin[0], origin[1], recipient.lat, recipient.lon) <= recipient.radius_km,
    );
    if (!recipients.length) return { sent: 0 };

    const names = await loadDisplayNames(admin, recipients.map((recipient) => recipient.user_id));
    let sent = 0;

    for (const recipient of recipients) {
      const { error: deliveryError } = await admin.from("ride_alert_deliveries").insert({
        request_id: ride.id,
        user_id: recipient.user_id,
        kind: "urgent",
      });
      if (deliveryError) {
        if (deliveryError.code !== "23505") {
          console.error("[region-alerts] delivery insert failed", deliveryError.message);
        }
        continue;
      }

      const name = names.get(recipient.user_id) ?? "";
      const title = requestTitle(ride);
      const subject = `Spoedritje: ${title} — ${ride.vertrekplaats} → ${ride.bestemming}`;
      const ok = await sendNotificationEmail(
        recipient.email,
        subject,
        urgentEmailHtml(ride, recipient, name),
        {
          text: urgentEmailText(ride, recipient, name),
          idempotencyKey: `region-alert-urgent-${ride.id}-${recipient.user_id}`,
        },
      );
      if (ok) {
        sent += 1;
      } else {
        await admin
          .from("ride_alert_deliveries")
          .delete()
          .eq("request_id", ride.id)
          .eq("user_id", recipient.user_id);
      }
    }

    return { sent };
  } catch (error) {
    console.error("[region-alerts] urgent send failed", requestId, error instanceof Error ? error.message : "unknown");
    return { sent: 0, skipped: "error" };
  }
}

export async function sendRegionDigest(): Promise<RegionAlertResult> {
  try {
    const admin = createAdminClient();
    if (!admin) return { sent: 0, skipped: "not_configured" };

    const recipients = (await loadRecipients(admin)).filter(
      (recipient) =>
        recipient.email_notifications !== false &&
        typeof recipient.lat === "number" &&
        typeof recipient.lon === "number",
    );
    if (!recipients.length) return { sent: 0 };

    const since = new Date(Date.now() - DIGEST_WINDOW_HOURS * 3600 * 1000).toISOString();
    const [createdResult, releasedResult] = await Promise.all([
      admin
        .from("requests")
        .select("*")
        .eq("status", "open")
        .eq("is_example", false)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(DIGEST_MAX_RIDES),
      admin
        .from("requests")
        .select("*")
        .eq("status", "open")
        .eq("is_example", false)
        .gte("released_at", since)
        .order("released_at", { ascending: false })
        .limit(DIGEST_MAX_RIDES),
    ]);
    if (createdResult.error || releasedResult.error) {
      console.error(
        "[region-alerts] digest rides query failed",
        createdResult.error?.message ?? releasedResult.error?.message ?? "unknown",
      );
      return { sent: 0, skipped: "query_failed" };
    }
    const ridesById = new Map<string, RideRow>();
    for (const row of [...(createdResult.data ?? []), ...(releasedResult.data ?? [])] as RideRow[]) {
      ridesById.set(row.id, row);
    }
    const rides = [...ridesById.values()]
      .filter((ride) => Date.parse(rideOpenedAt(ride)) >= Date.parse(since))
      .sort((a, b) => Date.parse(rideOpenedAt(b)) - Date.parse(rideOpenedAt(a)))
      .slice(0, DIGEST_MAX_RIDES);
    if (!rides.length) return { sent: 0 };

    const originCache = new Map<string, Coordinates | null>();
    async function originFor(place: string): Promise<Coordinates | null> {
      const key = place.trim().toLowerCase();
      if (!originCache.has(key)) originCache.set(key, await geocodePlace(place));
      return originCache.get(key) ?? null;
    }

    const names = await loadDisplayNames(admin, recipients.map((recipient) => recipient.user_id));
    let sent = 0;

    for (const recipient of recipients) {
      const alertCreatedAt = Date.parse(recipient.alert_created_at);
      const matching: RideRow[] = [];
      for (const ride of rides) {
        if (ride.created_by === recipient.user_id) continue;
        if (Number.isFinite(alertCreatedAt) && Date.parse(rideOpenedAt(ride)) < alertCreatedAt) continue;
        const origin = await originFor(ride.vertrekplaats);
        if (!origin) continue;
        if (distanceKm(origin[0], origin[1], recipient.lat, recipient.lon) <= recipient.radius_km) {
          matching.push(ride);
        }
      }
      if (!matching.length) continue;

      const deliveryRows = matching.map((ride) => ({
        request_id: ride.id,
        user_id: recipient.user_id,
        kind: "digest" as const,
      }));
      const { data: inserted, error: deliveryError } = await admin
        .from("ride_alert_deliveries")
        .upsert(deliveryRows, { onConflict: "request_id,user_id", ignoreDuplicates: true })
        .select("request_id");
      if (deliveryError) {
        console.error("[region-alerts] digest delivery insert failed", deliveryError.message);
        continue;
      }
      const insertedIds = new Set(((inserted ?? []) as Array<{ request_id: string }>).map((row) => row.request_id));
      if (!insertedIds.size) continue;

      const toSend = matching.filter((ride) => insertedIds.has(ride.id));
      const name = names.get(recipient.user_id) ?? "";
      const count = toSend.length;
      const subject = count === 1
        ? `Nieuw ritje in de buurt van ${recipient.place}`
        : `${count} nieuwe ritjes in de buurt van ${recipient.place}`;
      const ok = await sendNotificationEmail(
        recipient.email,
        subject,
        digestEmailHtml(toSend, recipient, name),
        {
          text: digestEmailText(toSend, recipient, name),
        },
      );
      if (ok) {
        sent += 1;
      } else {
        await admin
          .from("ride_alert_deliveries")
          .delete()
          .eq("user_id", recipient.user_id)
          .in("request_id", [...insertedIds]);
      }
    }

    return { sent };
  } catch (error) {
    console.error("[region-alerts] digest failed", error instanceof Error ? error.message : "unknown");
    return { sent: 0, skipped: "error" };
  }
}
