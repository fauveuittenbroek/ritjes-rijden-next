import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendUrgentRegionAlerts } from "@/lib/region-alerts";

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

  const result = await sendUrgentRegionAlerts(id);
  return NextResponse.json({ ok: true, ...result });
}
