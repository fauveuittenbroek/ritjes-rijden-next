import { NextResponse } from "next/server";

type PdokDoc = { id?: string; weergavenaam?: string };
type PdokResponse = { response?: { docs?: PdokDoc[] } };

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) return NextResponse.json({ suggestions: [] });

  try {
    const params = new URLSearchParams({
      q: query.slice(0, 120),
      fq: "type:adres",
      rows: "6",
    });
    const response = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/suggest?${params.toString()}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
    });
    if (!response.ok) return NextResponse.json({ suggestions: [] });

    const data = (await response.json()) as PdokResponse;
    const suggestions = (data.response?.docs ?? [])
      .filter((doc): doc is { id: string; weergavenaam: string } => Boolean(doc.id && doc.weergavenaam))
      .map((doc) => ({ id: doc.id, label: doc.weergavenaam }));

    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json({ suggestions: [] });
  }
}
