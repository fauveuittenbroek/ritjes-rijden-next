export type Coordinates = [number, number];

type PdokDoc = { centroide_ll?: string };
type PdokResponse = { response?: { docs?: PdokDoc[] } };

const cache = new Map<string, Coordinates>();

function parsePoint(value: string | undefined): Coordinates | null {
  const match = value?.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/);
  if (!match) return null;
  const lon = Number(match[1]);
  const lat = Number(match[2]);
  return Number.isFinite(lat) && Number.isFinite(lon) ? [lat, lon] : null;
}

export async function geocodePlace(place: string): Promise<Coordinates | null> {
  const query = place.trim();
  if (!query) return null;
  const key = query.toLowerCase();
  const cached = cache.get(key);
  if (cached) return cached;
  try {
    const params = new URLSearchParams({
      q: query.slice(0, 160),
      rows: "1",
    });
    const response = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?${params.toString()}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as PdokResponse;
    const coordinates = parsePoint(data.response?.docs?.[0]?.centroide_ll);
    if (!coordinates) return null;
    cache.set(key, coordinates);
    return coordinates;
  } catch {
    return null;
  }
}
