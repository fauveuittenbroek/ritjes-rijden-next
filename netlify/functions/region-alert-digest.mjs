async function handler() {
  const base = (process.env.URL || process.env.DEPLOY_PRIME_URL || "").replace(/\/$/, "");
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!base || !secret) {
    console.error("[region-alert-digest] URL or CRON_SECRET missing");
    return new Response("not configured", { status: 503 });
  }

  const response = await fetch(`${base}/api/cron/region-alerts`, {
    method: "POST",
    headers: { "x-cron-secret": secret },
  });
  const body = await response.text();
  console.log("[region-alert-digest]", response.status, body);
  return new Response(body, { status: response.status });
}

export default handler;

export const config = {
  schedule: "0 16 * * *",
};
