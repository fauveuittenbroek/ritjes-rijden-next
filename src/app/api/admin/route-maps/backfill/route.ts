import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { generateAndStoreRouteMap, type RouteMapRequest } from "@/lib/route-map";
import { routeMapMatchesPlaces } from "@/lib/route-map-key";

const BATCH_SIZE = 2;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!process.env.MAPBOX_ACCESS_TOKEN?.trim()) {
    return NextResponse.json({ error: "route_map_not_configured" }, { status: 503 });
  }

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "route_map_storage_not_configured" }, { status: 503 });

  const body = await request.json().catch(() => ({})) as { offset?: unknown };
  const offset = typeof body.offset === "number" && Number.isInteger(body.offset) && body.offset >= 0
    ? Math.min(body.offset, 100_000)
    : 0;

  const { data, error, count } = await admin
    .from("requests")
    .select("id,created_by,vertrekplaats,bestemming,route_map_path,status", { count: "exact" })
    .in("status", ["open", "claimed"])
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .range(offset, offset + BATCH_SIZE - 1);

  if (error) {
    console.error("[route-map-backfill] query failed", error.message);
    return NextResponse.json({ error: "route_map_query_failed" }, { status: 500 });
  }

  const rows = (data ?? []) as RouteMapRequest[];
  let generated = 0;
  let failed = 0;
  for (const row of rows) {
    if (routeMapMatchesPlaces(row.route_map_path, row.vertrekplaats, row.bestemming)) continue;
    try {
      const result = await generateAndStoreRouteMap(admin, row);
      if (result) generated += 1;
      else failed += 1;
    } catch (error) {
      failed += 1;
      console.error("[route-map-backfill] generation failed", row.id, error instanceof Error ? error.message : "unknown");
    }
  }

  const total = count ?? 0;
  const nextOffset = offset + rows.length;
  return NextResponse.json({
    generated,
    failed,
    total,
    nextOffset,
    done: nextOffset >= total || rows.length === 0,
  });
}
