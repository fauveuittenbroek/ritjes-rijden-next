import { redirect } from "next/navigation";

type SearchParams = Promise<{ q?: string | string[] }>;

export default async function RidesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawQuery = params.q;
  const query = (Array.isArray(rawQuery) ? rawQuery[0] : rawQuery)?.trim() ?? "";
  redirect(query ? `/feed?q=${encodeURIComponent(query)}` : "/feed");
}
