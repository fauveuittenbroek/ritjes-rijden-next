import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Uitnodigingslinks · Ritjes.com" };

type InviteRow = {
  id: string;
  label: string;
  token: string;
  uses: number;
  max_uses: number | null;
  member_count: number;
  active: boolean;
  expires_at: string | null;
  created_at: string;
};

function formatDate(value: string | null): string {
  if (!value) return "Geen einddatum";
  return new Date(value).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" });
}

function inviteStatus(invite: InviteRow): { text: string; className: string } {
  if (!invite.active) return { text: "Ingetrokken", className: "invite-status-off" };
  if (invite.expires_at && new Date(invite.expires_at) <= new Date()) {
    return { text: "Verlopen", className: "invite-status-off" };
  }
  if (invite.max_uses != null && invite.uses >= invite.max_uses) {
    return { text: "Vol", className: "invite-status-off" };
  }
  return { text: "Actief", className: "invite-status-on" };
}

export default async function AdminInvitesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    return (
      <>
        <SiteHeader />
        <main>
          <Link href="/">Terug naar home</Link>
          <h1>Geen toegang</h1>
          <p>Deze pagina is alleen voor beheerders.</p>
        </main>
      </>
    );
  }

  const { data, error } = await supabase.rpc("admin_launch_invites");
  const invites = (data ?? []) as InviteRow[];
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ritjes.com").replace(/\/$/, "");

  return (
    <>
      <SiteHeader />
      <main>
        <Link href="/admin">Terug naar beheerhistorie</Link>
        <h1>Uitnodigingslinks</h1>
        <p>Deel deze link alleen met de bedoelde groep. Iedereen met de link kan meedoen tot de link vol, verlopen of ingetrokken is.</p>

        {error ? (
          <p>De uitnodigingen konden niet worden geladen. Controleer of de migratie is uitgevoerd.</p>
        ) : invites.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Groep</th>
                <th>Link</th>
                <th>Gebruikt</th>
                <th>Leden</th>
                <th>Status</th>
                <th>Geldig tot</th>
              </tr>
            </thead>
            <tbody>
              {invites.map((invite) => {
                const link = `${siteUrl}/uitnodiging/${invite.token}`;
                const status = inviteStatus(invite);
                return (
                  <tr key={invite.id}>
                    <td>{invite.label}</td>
                    <td>
                      <a className="invite-admin-link" href={link} target="_blank" rel="noreferrer">{link}</a>
                    </td>
                    <td>{invite.uses}{invite.max_uses != null ? ` / ${invite.max_uses}` : ""}</td>
                    <td>{invite.member_count}</td>
                    <td><span className={status.className}>{status.text}</span></td>
                    <td>{formatDate(invite.expires_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p>Er zijn nog geen uitnodigingslinks. Maak er een aan in de Supabase SQL Editor met een insert in <code>public.launch_invites</code>.</p>
        )}
      </main>
    </>
  );
}
