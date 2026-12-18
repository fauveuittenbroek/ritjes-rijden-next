import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import {
  AUTH_REQUEST_COLUMNS,
  AUTH_REQUEST_COLUMNS_BASIC,
  AUTH_REQUEST_COLUMNS_LEGACY_BASIC,
  PUBLIC_REQUEST_COLUMNS,
  REQUEST_COLUMNS_WITHOUT_PHOTO,
  LEGACY_REQUEST_COLUMNS_WITHOUT_PHOTO,
  Ride,
  rideFromRequest,
} from "@/lib/rides";

type RideRow = Parameters<typeof rideFromRequest>[0];
type DbClient = Awaited<ReturnType<typeof createClient>>;

export function publicStorageUrl(bucket: string, path: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!baseUrl) return "";
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${baseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encoded}`;
}

export function publicPhotoUrl(path: string): string {
  return publicStorageUrl("request-photos", path);
}

export function publicRouteMapUrl(path: string): string {
  return publicStorageUrl("route-maps", path);
}

export function isStillVisible(ride: Ride): boolean {
  if (ride.status === "open" || !ride.deadline) return true;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  return ride.deadline >= cutoff.toISOString().slice(0, 10);
}

export async function loadPublicRides(options?: {
  supabase?: DbClient;
  userId?: string | null;
  includeOwnership?: boolean;
}): Promise<Ride[]> {
  try {
    const supabase = options?.supabase ?? (await createClient());
    const userIdPromise = options?.userId === undefined
      ? supabase.auth.getUser().then(({ data }) => data.user?.id ?? null)
      : Promise.resolve(options.userId);
    const ownership = Boolean(options?.includeOwnership);
    const visibleStatuses = ownership ? ["open", "claimed", "completed"] : ["open"];
    let rows: RideRow[] | null;
    let primary: { data: unknown; error: unknown };
    if (ownership) {
      primary = await supabase
        .from("requests")
        .select(AUTH_REQUEST_COLUMNS)
        .in("status", visibleStatuses)
        .order("created_at", { ascending: false })
        .limit(100);
    } else {
      primary = await supabase
        .from("requests")
        .select(PUBLIC_REQUEST_COLUMNS)
        .in("status", visibleStatuses)
        .order("created_at", { ascending: false })
        .limit(100);
    }
    if (primary.error) {
      const fallback = ownership
        ? await supabase
            .from("requests")
            .select(AUTH_REQUEST_COLUMNS_BASIC)
            .in("status", visibleStatuses)
            .order("created_at", { ascending: false })
            .limit(100)
        : await supabase
            .from("requests")
            .select(REQUEST_COLUMNS_WITHOUT_PHOTO)
            .in("status", visibleStatuses)
            .order("created_at", { ascending: false })
            .limit(100);
      if (fallback.error) {
        const legacy = ownership
          ? await supabase
              .from("requests")
              .select(AUTH_REQUEST_COLUMNS_LEGACY_BASIC)
              .in("status", visibleStatuses)
              .order("created_at", { ascending: false })
              .limit(100)
          : await supabase
              .from("requests")
              .select(LEGACY_REQUEST_COLUMNS_WITHOUT_PHOTO)
              .in("status", visibleStatuses)
              .order("created_at", { ascending: false })
              .limit(100);
        rows = legacy.data as RideRow[] | null;
      } else {
        rows = fallback.data as RideRow[] | null;
      }
    } else {
      rows = primary.data as RideRow[] | null;
    }

    const userId = await userIdPromise;
    const rides = (rows ?? []).map((row) => rideFromRequest(row));
    const photoPaths = rides.flatMap((ride) => (ride.photoPath ? [ride.photoPath] : []));
    const signedUrls = new Map<string, string>();
    if (userId && photoPaths.length) {
      const { data: signed } = await supabase.storage.from("request-photos").createSignedUrls(photoPaths, 60 * 60);
      for (const item of signed ?? []) {
        if (item.path && item.signedUrl) signedUrls.set(item.path, item.signedUrl);
      }
    }
    for (const ride of rides) {
      if (!ride.photoPath) continue;
      ride.image = signedUrls.get(ride.photoPath) ?? publicPhotoUrl(ride.photoPath);
    }
    return rides;
  } catch {
    return [];
  }
}

export const loadRide = cache(async (id: string): Promise<{ ride: Ride | null; isAuthed: boolean }> => {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    let result: { data: RideRow | null; error: unknown };
    if (user) {
      result = await supabase.from("requests").select(AUTH_REQUEST_COLUMNS).eq("id", id).maybeSingle();
    } else {
      const { data, error } = await supabase.rpc("get_public_request", { _id: id });
      const row = Array.isArray(data) ? data[0] : data;
      result = { data: (row as RideRow | undefined) ?? null, error };
    }
    if (result.error) {
      result = user
        ? await supabase.from("requests").select(AUTH_REQUEST_COLUMNS_BASIC).eq("id", id).maybeSingle()
        : await supabase.from("requests").select(REQUEST_COLUMNS_WITHOUT_PHOTO).eq("id", id).maybeSingle();
      if (result.error) {
        result = user
          ? await supabase.from("requests").select(AUTH_REQUEST_COLUMNS_LEGACY_BASIC).eq("id", id).maybeSingle()
          : await supabase.from("requests").select(LEGACY_REQUEST_COLUMNS_WITHOUT_PHOTO).eq("id", id).maybeSingle();
      }
    }
    const data = result.data;
    if (!data) return { ride: null, isAuthed: Boolean(user) };

    const ride = rideFromRequest(data);
    ride.isCreator = Boolean(user && data.created_by === user.id);
    ride.isClaimer = Boolean(user && data.claimed_by === user.id);
    if (user && (ride.isCreator || ride.isClaimer)) {
      const { data: addresses } = await supabase.rpc("get_request_addresses", { _id: id });
      const address = Array.isArray(addresses) ? addresses[0] : null;
      if (address) {
        ride.pickupAddress = address.ophaaladres ?? null;
        ride.deliveryAddress = address.afleveradres ?? null;
      }
    }

    if (ride.photoPath) {
      if (user) {
        const { data: signed } = await supabase.storage
          .from("request-photos")
          .createSignedUrl(ride.photoPath, 60 * 60);
        ride.image = signed?.signedUrl ?? publicPhotoUrl(ride.photoPath);
      } else {
        ride.image = publicPhotoUrl(ride.photoPath);
      }
    }
    return { ride, isAuthed: Boolean(user) };
  } catch {
    return { ride: null, isAuthed: false };
  }
});
