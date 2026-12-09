import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendMatchEmails } from "@/lib/match-email";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { error } = await supabase.rpc("claim_request", { _id: id });
  if (error) return NextResponse.json({ error: "claim_failed" }, { status: 400 });

  try {
    await sendMatchEmails(id);
  } catch (error) {
    console.error("[claim] match email failed", error);
  }

  return NextResponse.json({ ok: true });
}
