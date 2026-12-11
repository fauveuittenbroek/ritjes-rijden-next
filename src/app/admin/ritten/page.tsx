import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { AdminRequestActions } from "@/components/admin-request-actions";

export const metadata: Metadata = { title: "Ritten · Ritjes.com" };

type RequestRow = {
  id: string;
  title: string | null;
  origin: string;
  destination: string;
  status: string;
  hidden_at: string | null;
  created_at: string;
  creator_email: string | null;
};

export default async function AdminRequestsPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin");

  const { data } = await supabase.rpc("admin_requests");
  const requests = (data ?? []) as RequestRow[];

  return (
    <>
      <SiteHeader />
      <main>
        <Link href="/admin">← Terug naar beheer</Link>
        <h1>Ritten</h1>
        <table className="admin-table">
          <thead><tr><th>Datum</th><th>Rit</th><th>Status</th><th>Plaatser</th><th></th></tr></thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td>{new Date(request.created_at).toLocaleDateString("nl-NL")}</td>
                <td><Link href={`/rides/${request.id}`}>{request.title ?? "Rit"}</Link><br /><small>{request.origin} → {request.destination}</small></td>
                <td>{request.hidden_at ? "Verborgen" : request.status === "open" ? "Open" : "Geaccepteerd"}</td>
                <td>{request.creator_email ?? "—"}</td>
                <td><AdminRequestActions requestId={request.id} hidden={Boolean(request.hidden_at)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    </>
  );
}
