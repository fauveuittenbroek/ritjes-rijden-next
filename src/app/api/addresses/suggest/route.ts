import { NextResponse } from "next/server";

type PdokDoc = { id?: string; weergavenaam?: string };
type PdokResponse = {
  response?: { docs?: PdokDoc[] };
  spellcheck?: { collations?: unknown[] };
};

type Suggestion = { id: string; label: string };

function parseSuggestions(data: PdokResponse): Suggestion[] {
  return (data.response?.docs ?? [])
    .filter((doc): doc is { id: string; weergavenaam: string } => Boolean(doc.id && doc.weergavenaam))
    .map((doc) => ({ id: doc.id, label: doc.weergavenaam }));
}

function correction(data: PdokResponse): string | null {
  for (const item of data.spellcheck?.collations ?? []) {
    if (!item || typeof item !== "object") continue;
    const value = (item as { collationQuery?: unknown }).collationQuery;
    if (typeof value === "string" && value.trim()) {
      const trimmed = value.trim();
      return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    }
  }
  return null;
}

async function search(query: string): Promise<{ data: PdokResponse | null; suggestions: Suggestion[] }> {
  const params = new URLSearchParams({
    q: query.slice(0, 120),
    fq: "type:adres",
    rows: "6",
  });
  const response = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/suggest?${params.toString()}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 86400 },
  });
  if (!response.ok) return { data: null, suggestions: [] };
  const data = (await response.json()) as PdokResponse;
  return { data, suggestions: parseSuggestions(data) };
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) return NextResponse.json({ suggestions: [] });

  try {
    const first = await search(query);
    if (first.suggestions.length) return NextResponse.json({ suggestions: first.suggestions });

    const corrected = first.data ? correction(first.data) : null;
    if (corrected) {
      const second = await search(corrected);
      if (second.suggestions.length) {
        return NextResponse.json({ suggestions: second.suggestions, corrected });
      }
    }

    return NextResponse.json({ suggestions: [] });
  } catch {
    return NextResponse.json({ suggestions: [] });
  }
}
