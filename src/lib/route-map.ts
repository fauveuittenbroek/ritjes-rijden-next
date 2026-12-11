import { geocodePlace } from "@/lib/geocode";
import { createAdminClient } from "@/lib/supabase/admin";
import { routeMapKey } from "@/lib/route-map-key";

type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;

type MapboxRouteResponse = {
  routes?: Array<{ geometry?: string }>;
};

export type RouteMapRequest = {
  id: string;
  created_by: string;
  vertrekplaats: string;
  bestemming: string;
  route_map_path: string | null;
  status?: string;
};

export type RouteMapResult = {
  path: string;
  bytes: number;
};

async function drivingGeometry(
  origin: [number, number],
  destination: [number, number],
  token: string,
): Promise<string | null> {
  const url = new URL(
    `https://api.mapbox.com/directions/v5/mapbox/driving/${origin[0]},${origin[1]};${destination[0]},${destination[1]}`,
  );
  url.searchParams.set("geometries", "polyline");
  url.searchParams.set("overview", "simplified");
  url.searchParams.set("steps", "false");
  url.searchParams.set("access_token", token);

  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9000) });
    if (!response.ok) {
      console.warn("[route-map] directions request failed", response.status);
      return null;
    }
    const data = (await response.json()) as MapboxRouteResponse;
    return data.routes?.[0]?.geometry ?? null;
  } catch {
    return null;
  }
}

async function staticRouteImage(
  origin: [number, number],
  destination: [number, number],
  token: string,
): Promise<Uint8Array | null> {
  const routeGeometry = await drivingGeometry(origin, destination, token);
  if (!routeGeometry) return null;
  const pathOverlay = `path-5+1f5d80-0.9(${encodeURIComponent(routeGeometry)})`;
  const originPin = `pin-s-a+1f5d80(${origin[0].toFixed(5)},${origin[1].toFixed(5)})`;
  const destinationPin = `pin-s-b+2f7d72(${destination[0].toFixed(5)},${destination[1].toFixed(5)})`;
  const overlay = `${pathOverlay},${originPin},${destinationPin}`;
  const url = new URL(`https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/${overlay}/auto/640x300.webp`);
  url.searchParams.set("padding", "42");
  url.searchParams.set("access_token", token);
  if (url.toString().length > 7900) return null;

  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!response.ok) {
      console.warn("[route-map] static image request failed", response.status);
      return null;
    }
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("image/webp")) return null;
    const image = new Uint8Array(await response.arrayBuffer());
    if (image.byteLength === 0 || image.byteLength > 300_000) return null;
    return image;
  } catch {
    return null;
  }
}

export async function generateAndStoreRouteMap(
  admin: AdminClient,
  request: RouteMapRequest,
  token = process.env.MAPBOX_ACCESS_TOKEN?.trim(),
): Promise<RouteMapResult | null> {
  if (!token) return null;

  const [originPoint, destinationPoint] = await Promise.all([
    geocodePlace(request.vertrekplaats),
    geocodePlace(request.bestemming),
  ]);
  if (!originPoint || !destinationPoint) return null;

  const origin: [number, number] = [originPoint[1], originPoint[0]];
  const destination: [number, number] = [destinationPoint[1], destinationPoint[0]];
  const image = await staticRouteImage(origin, destination, token);
  if (!image) return null;

  const path = `${request.id}-${routeMapKey(request.vertrekplaats, request.bestemming)}.webp`;
  const { error: uploadError } = await admin.storage.from("route-maps").upload(path, image, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: true,
  });
  if (uploadError) throw new Error("Routekaart uploaden mislukt");

  const { data: updatedRequest, error: updateError } = await admin
    .from("requests")
    .update({ route_map_path: path })
    .eq("id", request.id)
    .eq("created_by", request.created_by)
    .in("status", ["open", "claimed"])
    .select("id")
    .maybeSingle();
  if (updateError || !updatedRequest) throw new Error("Routekaart aan verzoek koppelen mislukt");

  if (request.route_map_path && request.route_map_path !== path) {
    await admin.storage.from("route-maps").remove([request.route_map_path]);
  }

  return { path, bytes: image.byteLength };
}
