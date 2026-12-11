import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { AdminReportActions } from "@/components/admin-report-actions";

export const metadata: Metadata = { title: "Rapporten · Ritjes.com" };

type ReportRow = {
  id: string;
  request_id: string;
  request_title: string | null;
  reason: string;
  status: string;
  created_at: string;
  reporter_email: string | null;
};

export default async function AdminReportsPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin");

  const { data } = await supabase.rpc("admin_reports");
  const reports = (data ?? []) as ReportRow[];

  return (
    <>
      <SiteHeader />
      <main>
        <Link href="/admin">← Terug naar beheer</Link>
        <h1>Rapporten</h1>
        {reports.length ? (
          <table className="admin-table">
            <thead><tr><th>Datum</th><th>Rit</th><th>Reden</th><th>Melder</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>{new Date(report.created_at).toLocaleString("nl-NL")}</td>
                  <td><Link href={`/rides/${report.request_id}`}>{report.request_title ?? report.request_id}</Link></td>
                  <td>{report.reason}</td>
                  <td>{report.reporter_email ?? "—"}</td>
                  <td>{report.status === "open" ? "Open" : "Afgehandeld"}</td>
                  <td>{report.status === "open" && <AdminReportActions reportId={report.id} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p>Er zijn geen rapporten.</p>}
      </main>
    </>
  );
}
