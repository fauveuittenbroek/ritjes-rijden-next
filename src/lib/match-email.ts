import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, sendNotificationEmail } from "@/lib/email";
import { formatRewardLabel } from "@/lib/reward";
import { formatNlPhone } from "@/lib/phone";

type RequestRow = {
  created_by: string;
  claimed_by: string | null;
  type: string;
  item_description: string | null;
  num_people: number | null;
  vertrekplaats: string;
  bestemming: string;
  ophaaladres: string | null;
  afleveradres: string | null;
  reward: number | string | null;
  status: string;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  phone: string | null;
  email_notifications?: boolean;
};

type Person = {
  email: string | null;
  name: string;
  phone: string;
  emailNotifications: boolean;
};

function requestTitle(row: RequestRow): string {
  if (row.type === "goederen") return row.item_description?.trim() || "Goederen";
  const people = row.num_people ?? 0;
  if (!people) return "Personenvervoer";
  return `Rit voor ${people} ${people === 1 ? "persoon" : "personen"}`;
}

function personName(displayName: string | null | undefined, email: string | null | undefined, fallback: string): string {
  const name = displayName?.trim();
  if (name) return name;
  const emailName = email?.split("@")[0]?.trim();
  return emailName || fallback;
}

function normalizeWhatsAppNumber(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `31${digits.slice(1)}`;
  if (!digits.startsWith("31") && digits.length === 9) digits = `31${digits}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

function whatsappLink(phone: string, name: string, title: string): string | null {
  const number = normalizeWhatsAppNumber(phone);
  if (!number) return null;
  const message = encodeURIComponent(`Hoi ${name}, leuk dat we via Ritjes.com een rit hebben voor "${title}"!`);
  return `https://wa.me/${number}?text=${message}`;
}

function pageUrl(requestId: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ritjes.com").replace(/\/$/, "");
  return `${base}/rides/${requestId}`;
}

function detailRows(rows: Array<[string, string]>): string {
  return rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#5d7180;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:6px 0;color:#10222f;font-weight:600;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
}

function plainDetails(rows: Array<[string, string]>): string {
  return rows.map(([label, value]) => `${label}: ${value}`).join("\n");
}

function emailHtml({
  recipientName,
  intro,
  title,
  rows,
  other,
  requestId,
  isCreator,
}: {
  recipientName: string;
  intro: string;
  title: string;
  rows: Array<[string, string]>;
  other: Person;
  requestId: string;
  isCreator: boolean;
}): string {
  const wa = whatsappLink(other.phone, other.name, title);
  const rideUrl = pageUrl(requestId);
  const contactLine = [
    other.name,
    formatNlPhone(other.phone) || "telefoon niet opgegeven",
    other.email || "e-mail niet opgegeven",
  ].filter(Boolean).join(" · ");

  return [
    '<!doctype html><html><body style="margin:0;padding:0;background:#f6f9fb;font-family:Arial,Helvetica,sans-serif;color:#10222f;">',
    '<div style="padding:28px 16px;">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e0eaf0;border-radius:16px;padding:28px;">',
    '<p style="margin:0 0 8px;color:#1f5d80;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Ritjes.com</p>',
    '<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;">Geregeld!</h1>',
    `<p style="margin:0 0 12px;font-size:16px;line-height:1.5;">Hoi ${escapeHtml(recipientName)},</p>`,
    `<p style="margin:0 0 20px;font-size:16px;line-height:1.5;">${intro}</p>`,
    `<table style="width:100%;border-collapse:collapse;font-size:15px;margin:0 0 20px;">${detailRows(rows)}</table>`,
    `<p style="margin:0 0 20px;font-size:15px;line-height:1.5;"><strong>Contact ${escapeHtml(other.name)}:</strong><br>${escapeHtml(contactLine)}</p>`,
    wa
      ? `<p style="margin:0 0 12px;"><a href="${wa}" style="display:inline-block;background:#184868;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Open WhatsApp met ${escapeHtml(other.name)}</a></p>`
      : "",
    `<p style="margin:0 0 20px;font-size:14px;"><a href="${rideUrl}" style="color:#184868;">Bekijk de rit op Ritjes.com</a></p>`,
    `<p style="margin:0;padding-top:16px;border-top:1px solid #e0eaf0;color:#5d7180;font-size:12px;line-height:1.5;">${isCreator ? "De gegevens van de rijder" : "De gegevens van de plaatser"} zijn alleen met jou gedeeld omdat de rit op Geregeld staat. Reageer op deze mail of mail naar welkom@ritjes.com als er iets niet klopt.</p>`,
    "</div></div></body></html>",
  ].join("");
}

function emailText({
  recipientName,
  intro,
  title,
  rows,
  other,
  requestId,
}: {
  recipientName: string;
  intro: string;
  title: string;
  rows: Array<[string, string]>;
  other: Person;
  requestId: string;
}): string {
  const wa = whatsappLink(other.phone, other.name, title);
  return [
    "Geregeld!",
    "",
    `Hoi ${recipientName},`,
    "",
    intro,
    "",
    plainDetails(rows),
    "",
    `Contact ${other.name}: ${formatNlPhone(other.phone) || "telefoon niet opgegeven"}${other.email ? ` · ${other.email}` : ""}`,
    wa ? `WhatsApp: ${wa}` : "",
    `Bekijk de rit: ${pageUrl(requestId)}`,
    "",
    "Reageer op deze mail of mail naar welkom@ritjes.com als er iets niet klopt.",
  ].join("\n");
}

export async function sendMatchEmails(requestId: string): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;

  const primary = await admin
    .from("requests")
    .select("created_by,claimed_by,type,item_description,num_people,vertrekplaats,bestemming,ophaaladres,afleveradres,reward,status")
    .eq("id", requestId)
    .maybeSingle<RequestRow>();
  if (primary.error || !primary.data) return;
  const request = primary.data;
  if (request.status !== "claimed" || !request.claimed_by) return;

  const [creatorResult, claimerResult, profilesResult] = await Promise.all([
    admin.auth.admin.getUserById(request.created_by),
    admin.auth.admin.getUserById(request.claimed_by),
    admin.from("profiles").select("id,display_name,phone,email_notifications").in("id", [request.created_by, request.claimed_by]),
  ]);

  const creatorEmail = creatorResult.data.user?.email ?? null;
  const claimerEmail = claimerResult.data.user?.email ?? null;
  if (!creatorEmail || !claimerEmail) return;

  const profiles = (profilesResult.data ?? []) as ProfileRow[];
  const creatorProfile = profiles.find((profile) => profile.id === request.created_by);
  const claimerProfile = profiles.find((profile) => profile.id === request.claimed_by);

  const creator: Person = {
    email: creatorEmail,
    name: personName(creatorProfile?.display_name, creatorEmail, "de plaatser"),
    phone: creatorProfile?.phone?.trim() ?? "",
    emailNotifications: creatorProfile?.email_notifications !== false,
  };
  const claimer: Person = {
    email: claimerEmail,
    name: personName(claimerProfile?.display_name, claimerEmail, "de rijder"),
    phone: claimerProfile?.phone?.trim() ?? "",
    emailNotifications: claimerProfile?.email_notifications !== false,
  };

  const title = requestTitle(request);
  const route = `${request.vertrekplaats} → ${request.bestemming}`;
  const pickup = request.ophaaladres?.trim() || request.vertrekplaats;
  const delivery = request.afleveradres?.trim() || request.bestemming;
  const reward = request.reward == null ? "Niet opgegeven" : formatRewardLabel(Number(request.reward));
  const rows: Array<[string, string]> = [
    ["Verzoek", title],
    ["Route", route],
    ["Ophaaladres", pickup],
    ["Afleveradres", delivery],
    ["Vergoeding", reward],
  ];

  const creatorIntro = `${escapeHtml(claimer.name)} heeft je verzoek geaccepteerd. De rit staat nu op <strong>Geregeld</strong>.`;
  const claimerIntro = `Je hebt het verzoek "${escapeHtml(title)}" van ${escapeHtml(creator.name)} geaccepteerd. De rit staat nu op <strong>Geregeld</strong>.`;
  const creatorIntroText = `${claimer.name} heeft je verzoek geaccepteerd. De rit staat nu op Geregeld.`;
  const claimerIntroText = `Je hebt het verzoek "${title}" van ${creator.name} geaccepteerd. De rit staat nu op Geregeld.`;
  const subject = `Geregeld! Gegevens voor ${title} (${route})`;

  const sendMatch = (recipient: Person, intro: string, introText: string, other: Person, isCreator: boolean) => {
    if (!recipient.email || !recipient.emailNotifications) return Promise.resolve(true);
    return sendNotificationEmail(
      recipient.email,
      subject,
      emailHtml({ recipientName: recipient.name, intro, title, rows, other, requestId, isCreator }),
      {
        text: emailText({
          recipientName: recipient.name,
          intro: introText,
          title,
          rows,
          other,
          requestId,
        }),
      },
    );
  };

  const results = await Promise.allSettled([
    sendMatch(creator, creatorIntro, creatorIntroText, claimer, true),
    sendMatch(claimer, claimerIntro, claimerIntroText, creator, false),
  ]);

  for (const result of results) {
    if (result.status === "rejected" || result.value === false) {
      console.error("[match-email] sending failed", result.status === "rejected" ? result.reason : "resend rejected");
    }
  }
}
