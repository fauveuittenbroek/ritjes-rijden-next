import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null) as { step?: unknown } | null;
  const step = body?.step;
  if (step !== "pickup" && step !== "delivery") {
    return NextResponse.json({ error: "invalid_step" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await supabase.rpc("create_handshake", {
    _request_id: id,
    _step: step,
  });
  if (error) return NextResponse.json({ error: "handshake_failed" }, { status: 400 });

  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.token || !row?.code) return NextResponse.json({ error: "handshake_failed" }, { status: 400 });

  return NextResponse.json({ token: row.token, code: row.code, expiresAt: row.expires_at });
}
