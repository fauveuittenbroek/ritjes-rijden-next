import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { token?: unknown } | null;
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (token.length < 32) return NextResponse.json({ error: "invalid_token" }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await supabase.rpc("confirm_handshake", { _token: token });
  if (error) {
    const message = error.message.includes("expired")
      ? "Deze code is verlopen. Vraag om een nieuwe code."
      : error.message.includes("already been used")
        ? "Deze code is al gebruikt."
        : "Bevestigen is niet gelukt. Controleer of je met het juiste account bent ingelogd.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({ ok: true, requestId: row?.id ?? null });
}
