import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { generateAndStoreRouteMap, type RouteMapRequest } from "@/lib/route-map";
import { routeMapMatchesPlaces } from "@/lib/route-map-key";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!process.env.MAPBOX_ACCESS_TOKEN?.trim()) {
    return NextResponse.json({ error: "route_map_not_configured" }, { status: 503 });
  }

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "route_map_storage_not_configured" }, { status: 503 });

  const { data, error } = await admin
    .from("requests")
    .select("id,created_by,vertrekplaats,bestemming,route_map_path,status")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[route-map] request lookup failed", id, error.message);
    return NextResponse.json({ error: "route_map_lookup_failed" }, { status: 500 });
  }
  if (!data || data.created_by !== user.id || !["open", "claimed"].includes(data.status)) {
    return NextResponse.json({ error: "request_not_found" }, { status: 404 });
  }
  if (routeMapMatchesPlaces(data.route_map_path, data.vertrekplaats, data.bestemming)) {
    return NextResponse.json({ ok: true, existing: true });
  }

  try {
    const result = await generateAndStoreRouteMap(admin, data as RouteMapRequest);
    if (!result) return NextResponse.json({ error: "route_map_unavailable" }, { status: 502 });
    return NextResponse.json({ ok: true, bytes: result.bytes });
  } catch (error) {
    console.error("[route-map] generation failed", id, error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "route_map_generation_failed" }, { status: 502 });
  }
}
