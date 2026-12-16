create table if not exists public.ride_alerts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  place text not null check (char_length(btrim(place)) between 2 and 100),
  lat double precision not null,
  lon double precision not null,
  radius_km integer not null default 15 check (radius_km between 5 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ride_alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('urgent', 'digest')),
  created_at timestamptz not null default now(),
  unique (request_id, user_id)
);

alter table public.ride_alerts enable row level security;
alter table public.ride_alert_deliveries enable row level security;

revoke all on public.ride_alerts from public, anon, authenticated;
revoke all on public.ride_alert_deliveries from public, anon, authenticated;

grant select, insert, update, delete on public.ride_alerts to authenticated;

drop policy if exists ride_alerts_select_own on public.ride_alerts;
create policy ride_alerts_select_own on public.ride_alerts
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists ride_alerts_insert_own on public.ride_alerts;
create policy ride_alerts_insert_own on public.ride_alerts
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists ride_alerts_update_own on public.ride_alerts;
create policy ride_alerts_update_own on public.ride_alerts
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists ride_alerts_delete_own on public.ride_alerts;
create policy ride_alerts_delete_own on public.ride_alerts
  for delete to authenticated
  using (auth.uid() = user_id);

create or replace function public.region_alert_recipients()
returns table (
  user_id uuid,
  email text,
  place text,
  lat double precision,
  lon double precision,
  radius_km integer,
  email_notifications boolean,
  alert_created_at timestamptz
)
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    a.user_id,
    u.email::text,
    a.place,
    a.lat,
    a.lon,
    a.radius_km,
    coalesce(p.email_notifications, true),
    a.created_at
  from public.ride_alerts a
  join auth.users u on u.id = a.user_id
  left join public.profiles p on p.id = a.user_id
  where a.enabled = true
    and u.email is not null;
$$;

revoke all on function public.region_alert_recipients() from public, anon, authenticated;
grant execute on function public.region_alert_recipients() to service_role;

notify pgrst, 'reload schema';
