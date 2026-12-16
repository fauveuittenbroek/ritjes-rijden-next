import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendRegionDigest } from "@/lib/region-alerts";

async function authorized(request: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET?.trim();
  const header = request.headers.get("x-cron-secret")?.trim();
  if (secret && header && header === secret) return true;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  return isAdmin === true;
}

export async function POST(request: Request) {
  if (!(await authorized(request))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const result = await sendRegionDigest();
  return NextResponse.json({ ok: true, ...result });
}
