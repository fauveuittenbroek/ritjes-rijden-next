-- QR-bevestiging voor ophalen en afleveren, zonder betalingen.

alter table public.request_events drop constraint if exists request_events_event_type_check;
alter table public.request_events
  add constraint request_events_event_type_check
  check (event_type in (
    'claimed', 'released', 'edited', 'completed', 'reviewed',
    'pickup_confirmed', 'delivery_confirmed',
    'offer_proposed', 'offer_accepted', 'offer_declined'
  ));

create table if not exists public.ride_handshakes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  step text not null check (step in ('pickup', 'delivery')),
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  confirmed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (request_id, step)
);

create index if not exists ride_handshakes_token_idx on public.ride_handshakes (token_hash);
create index if not exists ride_handshakes_request_idx on public.ride_handshakes (request_id);

alter table public.ride_handshakes enable row level security;
revoke all on public.ride_handshakes from public, anon, authenticated;

create or replace function public.create_handshake(_request_id uuid, _step text)
returns table (token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_creator uuid;
  request_claimer uuid;
  request_status text;
  v_token text;
  v_expires timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if _step not in ('pickup', 'delivery') then
    raise exception 'Invalid handshake step' using errcode = '22023';
  end if;

  select r.created_by, r.claimed_by, r.status
    into request_creator, request_claimer, request_status
  from public.requests r
  where r.id = _request_id
  for update;

  if not found then
    raise exception 'Request not found' using errcode = '42501';
  end if;
  if request_status <> 'claimed' then
    raise exception 'Only a claimed request can be confirmed' using errcode = '42501';
  end if;
  if exists (select 1 from public.request_completions c where c.request_id = _request_id) then
    raise exception 'This request is already completed' using errcode = '42501';
  end if;

  if _step = 'pickup' then
    if auth.uid() is distinct from request_creator then
      raise exception 'Only the creator can show the pickup code' using errcode = '42501';
    end if;
    if exists (
      select 1 from public.ride_handshakes h
      where h.request_id = _request_id and h.step = 'pickup' and h.used_at is not null
    ) then
      raise exception 'Pickup is already confirmed' using errcode = '42501';
    end if;
  else
    if auth.uid() is distinct from request_claimer then
      raise exception 'Only the rider can show the delivery code' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.ride_handshakes h
      where h.request_id = _request_id and h.step = 'pickup' and h.used_at is not null
    ) then
      raise exception 'Pickup must be confirmed first' using errcode = '42501';
    end if;
    if exists (
      select 1 from public.ride_handshakes h
      where h.request_id = _request_id and h.step = 'delivery' and h.used_at is not null
    ) then
      raise exception 'Delivery is already confirmed' using errcode = '42501';
    end if;
  end if;

  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  v_expires := now() + interval '15 minutes';

  insert into public.ride_handshakes (request_id, step, token_hash, expires_at, created_by)
  values (_request_id, _step, md5(v_token), v_expires, auth.uid())
  on conflict (request_id, step) do update set
    token_hash = excluded.token_hash,
    expires_at = excluded.expires_at,
    created_by = excluded.created_by,
    created_at = now()
  where public.ride_handshakes.used_at is null;

  if not found then
    raise exception 'This handshake can no longer be generated' using errcode = '42501';
  end if;

  token := v_token;
  expires_at := v_expires;
  return next;
end;
$$;

create or replace function public.confirm_handshake(_token text)
returns public.requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  handshake public.ride_handshakes;
  request_row public.requests;
  result public.requests;
  request_creator uuid;
  request_claimer uuid;
  request_status text;
  event_kind text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if _token is null or length(_token) < 32 then
    raise exception 'Invalid handshake code' using errcode = '42501';
  end if;

  select * into handshake
  from public.ride_handshakes h
  where h.token_hash = md5(_token);

  if not found then
    raise exception 'Invalid or unknown handshake code' using errcode = '42501';
  end if;

  select * into request_row
  from public.requests r
  where r.id = handshake.request_id
  for update;

  if not found then
    raise exception 'Request not found' using errcode = '42501';
  end if;

  request_creator := request_row.created_by;
  request_claimer := request_row.claimed_by;
  request_status := request_row.status;

  if request_status <> 'claimed' then
    raise exception 'Only a claimed request can be confirmed' using errcode = '42501';
  end if;
  if handshake.used_at is not null then
    raise exception 'This handshake code has already been used' using errcode = '42501';
  end if;
  if handshake.expires_at < now() then
    raise exception 'This handshake code has expired' using errcode = '42501';
  end if;

  if handshake.step = 'pickup' then
    if auth.uid() is distinct from request_claimer then
      raise exception 'Only the rider can confirm pickup' using errcode = '42501';
    end if;
    event_kind := 'pickup_confirmed';
  else
    if auth.uid() is distinct from request_creator then
      raise exception 'Only the creator can confirm delivery' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.ride_handshakes h
      where h.request_id = handshake.request_id and h.step = 'pickup' and h.used_at is not null
    ) then
      raise exception 'Pickup must be confirmed first' using errcode = '42501';
    end if;
    event_kind := 'delivery_confirmed';
  end if;

  update public.ride_handshakes h
  set used_at = now(), confirmed_by = auth.uid()
  where h.id = handshake.id and h.used_at is null;

  if not found then
    raise exception 'This handshake code has already been used' using errcode = '42501';
  end if;

  insert into public.request_events (request_id, event_type, actor_id, actor_email, request_title)
  values (
    handshake.request_id, event_kind, auth.uid(),
    (select email from auth.users where id = auth.uid()),
    coalesce(request_row.item_description, request_row.bestemming, 'Rit')
  );

  if handshake.step = 'delivery' then
    insert into public.request_completions (request_id, completed_by)
    values (handshake.request_id, auth.uid())
    on conflict (request_id) do nothing;

    insert into public.request_events (request_id, event_type, actor_id, actor_email, request_title)
    values (
      handshake.request_id, 'completed', auth.uid(),
      (select email from auth.users where id = auth.uid()),
      coalesce(request_row.item_description, request_row.bestemming, 'Rit')
    );
  end if;

  select * into result from public.requests r where r.id = handshake.request_id;
  return result;
end;
$$;

create or replace function public.handshake_status(_request_id uuid)
returns table (pickup_confirmed_at timestamptz, delivery_confirmed_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select h.used_at from public.ride_handshakes h
      where h.request_id = _request_id and h.step = 'pickup'),
    (select h.used_at from public.ride_handshakes h
      where h.request_id = _request_id and h.step = 'delivery')
  where exists (
    select 1 from public.requests r
    where r.id = _request_id
      and auth.uid() is not null
      and (r.created_by = auth.uid() or r.claimed_by = auth.uid())
  );
$$;

revoke all on function public.create_handshake(uuid, text) from public, anon, authenticated;
revoke all on function public.confirm_handshake(text) from public, anon, authenticated;
revoke all on function public.handshake_status(uuid) from public, anon, authenticated;

grant execute on function public.create_handshake(uuid, text) to authenticated;
grant execute on function public.confirm_handshake(text) to authenticated;
grant execute on function public.handshake_status(uuid) to authenticated;
