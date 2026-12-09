import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MESSAGES: Record<string, string> = {
  invalid_code: "Deze code klopt niet. Probeer het opnieuw.",
  too_many_attempts: "Te veel foute pogingen. Vraag om een nieuwe code.",
  expired: "Deze code is verlopen. Vraag om een nieuwe code.",
  used: "Deze code is al gebruikt.",
  missing: "Vraag de andere partij eerst om een code te maken.",
  not_allowed: "Je bent niet de juiste partij om deze stap te bevestigen.",
  pickup_first: "Bevestig eerst het ophalen.",
  not_available: "Deze rit kan nu niet worden bevestigd.",
  invalid_step: "Ongeldige stap.",
  unauthorized: "Je sessie is verlopen. Log opnieuw in en probeer het nog een keer.",
};

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null) as { step?: unknown; code?: unknown } | null;
  const step = body?.step;
  const code = typeof body?.code === "string" ? body.code : "";
  if (step !== "pickup" && step !== "delivery") {
    return NextResponse.json({ error: "invalid_step" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Log opnieuw in om te bevestigen." }, { status: 401 });

  const { data, error } = await supabase.rpc("confirm_handshake_code", {
    _request_id: id,
    _step: step,
    _code: code,
  });
  if (error) {
    console.error("[confirm-code] rpc failed", error.message);
    return NextResponse.json({ error: "Bevestigen is niet gelukt. Probeer het opnieuw." }, { status: 400 });
  }

  const result = typeof data === "string" ? data : Array.isArray(data) ? data[0] : null;
  if (result === "ok") return NextResponse.json({ ok: true });

  return NextResponse.json(
    { error: MESSAGES[result ?? ""] ?? "Bevestigen is niet gelukt. Probeer het opnieuw." },
    { status: 400 },
  );
}
