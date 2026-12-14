import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendNewRideAdminEmail } from "@/lib/admin-ride-notify";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const { data } = await admin.from("requests").select("created_by").eq("id", id).maybeSingle();
  if (!data || data.created_by !== user.id) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const sent = await sendNewRideAdminEmail(id);
  if (!sent) return NextResponse.json({ error: "send_failed" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
