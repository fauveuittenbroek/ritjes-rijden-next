import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Gebruikers · Ritjes.com" };

type UserRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
  request_count: number;
  report_count: number;
};

type SearchParams = Promise<{ q?: string | string[] }>;

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin");

  const { data } = await supabase.rpc("admin_users");
  const params = await searchParams;
  const query = (Array.isArray(params.q) ? params.q[0] : params.q)?.trim().toLowerCase() ?? "";
  const allUsers = (data ?? []) as UserRow[];
  const users = query
    ? allUsers.filter((user) => `${user.email ?? ""} ${user.display_name ?? ""}`.toLowerCase().includes(query))
    : allUsers;

  return (
    <>
      <SiteHeader />
      <main>
        <Link href="/admin">← Terug naar beheer</Link>
        <h1>Gebruikers</h1>
        <form className="admin-search" action="/admin/gebruikers" method="get">
          <input type="search" name="q" defaultValue={query} placeholder="Zoek op e-mail of naam" aria-label="Zoek gebruikers" />
          <button type="submit" className="button-secondary">Zoeken</button>
        </form>
        <table className="admin-table">
          <thead><tr><th>E-mail</th><th>Naam</th><th>Sinds</th><th>Ritten</th><th>Rapporten</th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.email ?? "—"}</td>
                <td>{user.display_name ?? "—"}</td>
                <td>{new Date(user.created_at).toLocaleDateString("nl-NL")}</td>
                <td>{user.request_count}</td>
                <td>{user.report_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    </>
  );
}
