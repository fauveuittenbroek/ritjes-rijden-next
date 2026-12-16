import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { geocodePlace } from "@/lib/geocode";

type Body = {
  enabled?: unknown;
  place?: unknown;
  radiusKm?: unknown;
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body) return NextResponse.json({ error: "invalid_body" }, { status: 400 });

  const enabled = body.enabled === true;
  const place = typeof body.place === "string" ? body.place.trim() : "";
  const radiusKm =
    typeof body.radiusKm === "number" && Number.isFinite(body.radiusKm)
      ? Math.min(100, Math.max(5, Math.round(body.radiusKm)))
      : 15;

  if (!enabled) {
    const { error } = await supabase
      .from("ride_alerts")
      .update({ enabled: false, updated_at: new Date().toISOString() })
      .eq("user_id", user.id);
    if (error) return NextResponse.json({ error: "save_failed" }, { status: 500 });
    return NextResponse.json({ ok: true, enabled: false });
  }

  if (place.length < 2) return NextResponse.json({ error: "place_required" }, { status: 400 });

  const coordinates = await geocodePlace(place);
  if (!coordinates) return NextResponse.json({ error: "place_not_found" }, { status: 422 });

  const { error } = await supabase.from("ride_alerts").upsert(
    {
      user_id: user.id,
      enabled: true,
      place,
      lat: coordinates[0],
      lon: coordinates[1],
      radius_km: radiusKm,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) return NextResponse.json({ error: "save_failed" }, { status: 500 });
  return NextResponse.json({ ok: true, enabled: true, place, radiusKm });
}
