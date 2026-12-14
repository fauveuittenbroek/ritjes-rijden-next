import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, sendNotificationEmail } from "@/lib/email";
import { formatRewardLabel } from "@/lib/reward";

type RequestRow = {
  id: string;
  created_by: string;
  type: string;
  item_description: string | null;
  num_people: number | null;
  vertrekplaats: string;
  bestemming: string;
  reward: number | string | null;
  scheduled_at: string | null;
  deadline_date: string | null;
};

function requestTitle(row: RequestRow): string {
  if (row.type === "goederen") return row.item_description?.trim() || "Goederen";
  const people = row.num_people ?? 0;
  return people ? `Rit voor ${people} ${people === 1 ? "persoon" : "personen"}` : "Personenvervoer";
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export async function sendNewRideAdminEmail(requestId: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin) return false;

  const { data } = await admin
    .from("requests")
    .select("id,created_by,type,item_description,num_people,vertrekplaats,bestemming,reward,scheduled_at,deadline_date")
    .eq("id", requestId)
    .maybeSingle<RequestRow>();
  if (!data) return false;

  const [creatorResult, profileResult] = await Promise.all([
    admin.auth.admin.getUserById(data.created_by),
    admin.from("profiles").select("display_name").eq("id", data.created_by).maybeSingle(),
  ]);

  const email = creatorResult.data.user?.email ?? null;
  const name = profileResult.data?.display_name?.trim() || email?.split("@")[0] || "Onbekend";
  const title = requestTitle(data);
  const route = `${data.vertrekplaats} → ${data.bestemming}`;
  const reward = data.reward == null ? "In overleg" : formatRewardLabel(Number(data.reward));
  const date = formatDate(data.type === "personen" ? data.scheduled_at : data.deadline_date);
  const type = data.type === "goederen" ? "Spullen" : "Personen";
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ritjes.com").replace(/\/$/, "");
  const rideUrl = `${baseUrl}/rides/${data.id}`;
  const subject = `Nieuw ritje: ${title} (${route})`;

  const rows: Array<[string, string]> = [
    ["Type", type],
    ["Titel", title],
    ["Route", route],
    ["Vergoeding", reward],
    ...(date ? [[data.type === "personen" ? "Datum" : "Deadline", date] as [string, string]] : []),
    ["Geplaatst door", `${name}${email ? ` (${email})` : ""}`],
  ];

  const html = [
    '<!doctype html><html><body style="margin:0;padding:0;background:#f6f9fb;font-family:Arial,Helvetica,sans-serif;color:#10222f;">',
    '<div style="padding:28px 16px;">',
    '<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e0eaf0;border-radius:16px;padding:28px;">',
    '<p style="margin:0 0 8px;color:#1f5d80;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Ritjes.com beheer</p>',
    '<h1 style="margin:0 0 16px;font-size:25px;line-height:1.2;">Nieuw ritje geplaatst</h1>',
    '<table style="width:100%;border-collapse:collapse;font-size:15px;margin:0 0 20px;">',
    ...rows.map(([label, value]) => `<tr><td style="padding:6px 12px 6px 0;color:#5d7180;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:6px 0;color:#10222f;font-weight:600;">${escapeHtml(value)}</td></tr>`),
    "</table>",
    `<p style="margin:0 0 18px;"><a href="${rideUrl}" style="display:inline-block;background:#184868;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Bekijk het ritje</a></p>`,
    `<p style="margin:0;color:#5d7180;font-size:12px;line-height:1.5;">Deze melding wordt automatisch verstuurd bij elk nieuw ritje.</p>`,
    "</div></div></body></html>",
  ].join("");

  const text = [
    "Nieuw ritje geplaatst",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    `Bekijk het ritje: ${rideUrl}`,
  ].join("\n");

  const recipient = process.env.NEW_RIDE_NOTIFICATION_EMAIL?.trim() || "muittenbroek@hotmail.com";
  return sendNotificationEmail(recipient, subject, html, {
    text,
    idempotencyKey: `new-ride-${data.id}`,
  });
}
