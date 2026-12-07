-- Beheerdersoverzicht van uitnodigingslinks.
-- De tabellen zelf blijven afgeschermd; alleen beheerders kunnen dit via de RPC lezen.

insert into public.admins (user_id)
select u.id
from auth.users u
where lower(u.email) in ('fauve.stolwijk@gmail.com', 'fauvestolwijk@hotmail.com')
on conflict (user_id) do nothing;

create or replace function public.admin_launch_invites()
returns table (
  id uuid,
  label text,
  token text,
  uses integer,
  max_uses integer,
  member_count bigint,
  active boolean,
  expires_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    i.id,
    i.label,
    i.token,
    i.uses,
    i.max_uses,
    (
      select count(*)
      from public.launch_tester_users tu
      where tu.invite_id = i.id
        and tu.revoked_at is null
    ) as member_count,
    i.active,
    i.expires_at,
    i.created_at
  from public.launch_invites i
  where public.is_admin()
  order by i.created_at desc;
$$;

revoke all on function public.admin_launch_invites() from public, anon, authenticated;
grant execute on function public.admin_launch_invites() to authenticated;
