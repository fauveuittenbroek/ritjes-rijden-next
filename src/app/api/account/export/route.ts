import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [profile, placed, accepted, writtenReviews, receivedReviews] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("requests").select("*").eq("created_by", user.id).order("created_at", { ascending: false }),
    supabase.from("requests").select("*").eq("claimed_by", user.id).order("created_at", { ascending: false }),
    supabase.from("request_reviews").select("*").eq("reviewer_id", user.id).order("created_at", { ascending: false }),
    supabase.from("request_reviews").select("*").eq("reviewee_id", user.id).order("created_at", { ascending: false }),
  ]);

  const payload = {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email, created_at: user.created_at },
    profile: profile.data,
    requests_placed: placed.data ?? [],
    requests_accepted: accepted.data ?? [],
    reviews_written: writtenReviews.data ?? [],
    reviews_received: receivedReviews.data ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ritjes-gegevens.json"',
      "Cache-Control": "no-store",
    },
  });
}
