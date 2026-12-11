import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const { error: releaseError } = await admin
    .from("requests")
    .update({ claimed_by: null, status: "open" })
    .eq("claimed_by", user.id);
  if (releaseError) return NextResponse.json({ error: "delete_failed" }, { status: 500 });

  const { error: deleteRequestsError } = await admin.from("requests").delete().eq("created_by", user.id);
  if (deleteRequestsError) return NextResponse.json({ error: "delete_failed" }, { status: 500 });

  const { error: deleteUserError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteUserError) return NextResponse.json({ error: "delete_failed" }, { status: 500 });

  return NextResponse.json({ ok: true });
}
