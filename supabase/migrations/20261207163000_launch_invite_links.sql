-- Uitnodigingslinks voor gesloten testgroepen.
-- Een account dat via een geldige link inlogt, wordt gekoppeld aan de groep
-- en krijgt daarmee toegang tot de site terwijl construction_mode aan blijft.

create table if not exists public.launch_invites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text, '-', '') check (token = lower(token) and char_length(token) between 16 and 64),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  max_uses integer check (max_uses is null or max_uses > 0),
  uses integer not null default 0 check (uses >= 0),
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.launch_tester_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  invite_id uuid not null references public.launch_invites(id) on delete restrict,
  email text,
  redeemed_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists launch_tester_users_invite_idx
  on public.launch_tester_users (invite_id);

alter table public.launch_invites enable row level security;
alter table public.launch_tester_users enable row level security;
revoke all on public.launch_invites from public, anon, authenticated;
revoke all on public.launch_tester_users from public, anon, authenticated;

-- Toegang: bestaande e-mailadressen of een account dat een uitnodiging heeft gebruikt.
create or replace function public.is_launch_tester()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.launch_testers t
      join auth.users u on lower(u.email) = t.email
      where u.id = auth.uid()
    )
    or exists (
      select 1
      from public.launch_tester_users tu
      where tu.user_id = auth.uid()
        and tu.revoked_at is null
    );
$$;

-- Alleen status tonen; het token zelf wordt nooit teruggegeven.
create or replace function public.launch_invite_status(_token text)
returns table (
  label text,
  is_valid boolean,
  reason text,
  spots_left integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_invite public.launch_invites%rowtype;
begin
  select * into v_invite
  from public.launch_invites i
  where i.token = lower(btrim(_token));

  if not found then
    return query select null::text, false, 'invalid', 0;
    return;
  end if;

  if not v_invite.active then
    return query select v_invite.label, false, 'inactive', 0;
    return;
  end if;

  if v_invite.expires_at is not null and v_invite.expires_at <= now() then
    return query select v_invite.label, false, 'expired', 0;
    return;
  end if;

  if v_invite.max_uses is not null and v_invite.uses >= v_invite.max_uses then
    return query select v_invite.label, false, 'full', 0;
    return;
  end if;

  return query
    select
      v_invite.label,
      true,
      'ok',
      case
        when v_invite.max_uses is null then null
        else greatest(v_invite.max_uses - v_invite.uses, 0)
      end;
end;
$$;

-- Koppelt het ingelogde account aan de uitnodiging. Idempotent.
create or replace function public.redeem_launch_invite(_token text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_invite public.launch_invites%rowtype;
  v_email text;
begin
  if v_user_id is null then
    return 'unauthenticated';
  end if;

  select * into v_invite
  from public.launch_invites i
  where i.token = lower(btrim(_token))
  for update;

  if not found then
    return 'invalid';
  end if;

  if not v_invite.active then
    return 'inactive';
  end if;

  if v_invite.expires_at is not null and v_invite.expires_at <= now() then
    return 'expired';
  end if;

  if exists (
    select 1
    from public.launch_tester_users tu
    where tu.user_id = v_user_id
      and tu.revoked_at is null
  ) then
    return 'already';
  end if;

  if exists (
    select 1
    from public.launch_testers t
    join auth.users u on lower(u.email) = t.email
    where u.id = v_user_id
  ) then
    return 'already';
  end if;

  if v_invite.max_uses is not null and v_invite.uses >= v_invite.max_uses then
    return 'full';
  end if;

  select u.email into v_email
  from auth.users u
  where u.id = v_user_id;

  insert into public.launch_tester_users (user_id, invite_id, email)
  values (v_user_id, v_invite.id, v_email)
  on conflict (user_id) do update
    set invite_id = excluded.invite_id,
        email = excluded.email,
        redeemed_at = now(),
        revoked_at = null
    where launch_tester_users.revoked_at is not null;

  if not found then
    return 'already';
  end if;

  update public.launch_invites
  set uses = uses + 1
  where id = v_invite.id;

  return 'ok';
end;
$$;

revoke all on function public.launch_invite_status(text) from public;
revoke all on function public.redeem_launch_invite(text) from public;
grant execute on function public.launch_invite_status(text) to anon, authenticated;
grant execute on function public.redeem_launch_invite(text) to authenticated;
