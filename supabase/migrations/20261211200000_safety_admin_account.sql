alter table public.requests
  add column if not exists hidden_at timestamptz;

alter table public.profiles
  add column if not exists email_notifications boolean not null default true;

create table if not exists public.request_reports (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (request_id, reporter_id)
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.request_reports enable row level security;
alter table public.user_blocks enable row level security;
revoke all on public.request_reports from public, anon, authenticated;
revoke all on public.user_blocks from public, anon, authenticated;

drop policy if exists requests_select_public on public.requests;
create policy requests_select_public on public.requests
  for select to anon, authenticated
  using (
    status in ('open', 'claimed')
    and hidden_at is null
    and (not public.construction_mode() or public.is_launch_tester())
  );

create or replace function public.get_public_request(_id uuid)
returns table (
  id uuid,
  type text,
  item_description text,
  num_people integer,
  note text,
  contact_name text,
  photo_path text,
  vertrekplaats text,
  bestemming text,
  reward numeric,
  scheduled_at timestamptz,
  deadline_date date,
  status text,
  created_at timestamptz,
  is_urgent boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    r.type,
    r.item_description,
    r.num_people,
    r.note,
    r.contact_name,
    r.photo_path,
    r.vertrekplaats,
    r.bestemming,
    r.reward,
    r.scheduled_at,
    r.deadline_date,
    r.status,
    r.created_at,
    r.is_urgent
  from public.requests r
  where r.id = _id
    and r.status in ('open', 'claimed')
    and r.hidden_at is null;
$$;

create or replace function public.report_request(_request_id uuid, _reason text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return 'unauthorized';
  end if;
  if _reason is null or char_length(btrim(_reason)) < 3 then
    return 'invalid';
  end if;
  if not exists (select 1 from public.requests r where r.id = _request_id) then
    return 'missing';
  end if;

  insert into public.request_reports (request_id, reporter_id, reason)
  values (_request_id, auth.uid(), btrim(_reason))
  on conflict (request_id, reporter_id) do nothing;

  if not found then
    return 'duplicate';
  end if;
  return 'ok';
end;
$$;

create or replace function public.block_user(_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return 'unauthorized';
  end if;
  if _user_id is null or _user_id = auth.uid() then
    return 'self';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id)
  values (auth.uid(), _user_id)
  on conflict do nothing;
  return 'ok';
end;
$$;

create or replace function public.unblock_user(_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return 'unauthorized';
  end if;
  delete from public.user_blocks where blocker_id = auth.uid() and blocked_id = _user_id;
  return 'ok';
end;
$$;

create or replace function public.get_blocked_user_ids()
returns table (user_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked_id
  from public.user_blocks b
  where b.blocker_id = auth.uid();
$$;

create or replace function public.get_blocked_users()
returns table (user_id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked_id, p.display_name
  from public.user_blocks b
  left join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

create or replace function public.admin_stats()
returns table (
  users bigint,
  open_requests bigint,
  claimed_requests bigint,
  open_reports bigint,
  hidden_requests bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from auth.users),
    (select count(*) from public.requests where status = 'open' and hidden_at is null),
    (select count(*) from public.requests where status = 'claimed' and hidden_at is null),
    (select count(*) from public.request_reports where status = 'open'),
    (select count(*) from public.requests where hidden_at is not null)
  where public.is_admin();
$$;

create or replace function public.admin_reports()
returns table (
  id uuid,
  request_id uuid,
  request_title text,
  reason text,
  status text,
  created_at timestamptz,
  reporter_email text
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.request_id, q.item_description, r.reason, r.status, r.created_at, u.email
  from public.request_reports r
  join public.requests q on q.id = r.request_id
  left join auth.users u on u.id = r.reporter_id
  where public.is_admin()
  order by r.created_at desc
  limit 200;
$$;

create or replace function public.admin_resolve_report(_report_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    return 'forbidden';
  end if;
  update public.request_reports
  set status = 'resolved', resolved_at = now()
  where id = _report_id;
  return 'ok';
end;
$$;

create or replace function public.admin_users()
returns table (
  id uuid,
  email text,
  display_name text,
  created_at timestamptz,
  request_count bigint,
  report_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.email, p.display_name, u.created_at,
    (select count(*) from public.requests q where q.created_by = u.id),
    (select count(*) from public.request_reports r join public.requests q on q.id = r.request_id where q.created_by = u.id)
  from auth.users u
  left join public.profiles p on p.id = u.id
  where public.is_admin()
  order by u.created_at desc
  limit 200;
$$;

create or replace function public.admin_requests()
returns table (
  id uuid,
  title text,
  origin text,
  destination text,
  status text,
  hidden_at timestamptz,
  created_at timestamptz,
  creator_email text
)
language sql
stable
security definer
set search_path = ''
as $$
  select q.id, q.item_description, q.vertrekplaats, q.bestemming, q.status, q.hidden_at, q.created_at, u.email
  from public.requests q
  left join auth.users u on u.id = q.created_by
  where public.is_admin()
  order by q.created_at desc
  limit 200;
$$;

create or replace function public.admin_set_request_hidden(_request_id uuid, _hidden boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    return 'forbidden';
  end if;
  update public.requests
  set hidden_at = case when _hidden then now() else null end
  where id = _request_id;
  return 'ok';
end;
$$;

create or replace function public.admin_delete_request(_request_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    return 'forbidden';
  end if;
  delete from public.requests where id = _request_id;
  return 'ok';
end;
$$;

revoke all on function public.report_request(uuid, text) from public;
revoke all on function public.block_user(uuid) from public;
revoke all on function public.unblock_user(uuid) from public;
revoke all on function public.get_blocked_user_ids() from public;
revoke all on function public.get_blocked_users() from public;
revoke all on function public.admin_stats() from public;
revoke all on function public.admin_reports() from public;
revoke all on function public.admin_resolve_report(uuid) from public;
revoke all on function public.admin_users() from public;
revoke all on function public.admin_requests() from public;
revoke all on function public.admin_set_request_hidden(uuid, boolean) from public;
revoke all on function public.admin_delete_request(uuid) from public;

grant execute on function public.report_request(uuid, text) to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
grant execute on function public.get_blocked_user_ids() to authenticated;
grant execute on function public.get_blocked_users() to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_reports() to authenticated;
grant execute on function public.admin_resolve_report(uuid) to authenticated;
grant execute on function public.admin_users() to authenticated;
grant execute on function public.admin_requests() to authenticated;
grant execute on function public.admin_set_request_hidden(uuid, boolean) to authenticated;
grant execute on function public.admin_delete_request(uuid) to authenticated;
