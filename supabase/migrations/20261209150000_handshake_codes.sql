-- Korte bevestigingscode naast de QR, zodat de andere partij geen aparte browser/login nodig heeft.

alter table public.ride_handshakes
  add column if not exists code_hash text;

alter table public.ride_handshakes
  add column if not exists code_attempts integer not null default 0;

drop function if exists public.create_handshake(uuid, text);

create or replace function public.create_handshake(_request_id uuid, _step text)
returns table (token text, code text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_creator uuid;
  request_claimer uuid;
  request_status text;
  v_token text;
  v_code text;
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
  v_code := lpad(((floor(random() * 900000) + 100000)::int)::text, 6, '0');
  v_expires := now() + interval '15 minutes';

  insert into public.ride_handshakes (request_id, step, token_hash, code_hash, code_attempts, expires_at, created_by)
  values (_request_id, _step, md5(v_token), md5(v_code), 0, v_expires, auth.uid())
  on conflict (request_id, step) do update set
    token_hash = excluded.token_hash,
    code_hash = excluded.code_hash,
    code_attempts = 0,
    expires_at = excluded.expires_at,
    created_by = excluded.created_by,
    created_at = now()
  where public.ride_handshakes.used_at is null;

  if not found then
    raise exception 'This handshake can no longer be generated' using errcode = '42501';
  end if;

  token := v_token;
  code := v_code;
  expires_at := v_expires;
  return next;
end;
$$;

create or replace function public.confirm_handshake_code(_request_id uuid, _step text, _code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  handshake public.ride_handshakes;
  request_row public.requests;
  event_kind text;
  cleaned_code text := regexp_replace(coalesce(_code, ''), '\s', '', 'g');
begin
  if auth.uid() is null then
    return 'unauthorized';
  end if;
  if _step not in ('pickup', 'delivery') then
    return 'invalid_step';
  end if;
  if cleaned_code !~ '^[0-9]{6}$' then
    return 'invalid_code';
  end if;

  select * into handshake
  from public.ride_handshakes h
  where h.request_id = _request_id and h.step = _step
  for update;

  if not found then
    return 'missing';
  end if;

  select * into request_row
  from public.requests r
  where r.id = _request_id
  for update;

  if not found then
    return 'missing';
  end if;
  if request_row.status <> 'claimed' then
    return 'not_available';
  end if;
  if handshake.used_at is not null then
    return 'used';
  end if;
  if handshake.expires_at < now() then
    return 'expired';
  end if;
  if handshake.code_hash is null then
    return 'missing';
  end if;
  if handshake.code_attempts >= 5 then
    return 'too_many_attempts';
  end if;

  if _step = 'pickup' then
    if auth.uid() is distinct from request_row.claimed_by then
      return 'not_allowed';
    end if;
    event_kind := 'pickup_confirmed';
  else
    if auth.uid() is distinct from request_row.created_by then
      return 'not_allowed';
    end if;
    if not exists (
      select 1 from public.ride_handshakes h
      where h.request_id = _request_id and h.step = 'pickup' and h.used_at is not null
    ) then
      return 'pickup_first';
    end if;
    event_kind := 'delivery_confirmed';
  end if;

  if handshake.code_hash <> md5(cleaned_code) then
    update public.ride_handshakes
    set code_attempts = code_attempts + 1
    where id = handshake.id;
    return 'invalid_code';
  end if;

  update public.ride_handshakes
  set used_at = now(), confirmed_by = auth.uid()
  where id = handshake.id and used_at is null;

  if not found then
    return 'used';
  end if;

  insert into public.request_events (request_id, event_type, actor_id, actor_email, request_title)
  values (
    _request_id, event_kind, auth.uid(),
    (select email from auth.users where id = auth.uid()),
    coalesce(request_row.item_description, request_row.bestemming, 'Rit')
  );

  if _step = 'delivery' then
    insert into public.request_completions (request_id, completed_by)
    values (_request_id, auth.uid())
    on conflict (request_id) do nothing;

    insert into public.request_events (request_id, event_type, actor_id, actor_email, request_title)
    values (
      _request_id, 'completed', auth.uid(),
      (select email from auth.users where id = auth.uid()),
      coalesce(request_row.item_description, request_row.bestemming, 'Rit')
    );
  end if;

  return 'ok';
end;
$$;

revoke all on function public.create_handshake(uuid, text) from public, anon, authenticated;
revoke all on function public.confirm_handshake_code(uuid, text, text) from public, anon, authenticated;

grant execute on function public.create_handshake(uuid, text) to authenticated;
grant execute on function public.confirm_handshake_code(uuid, text, text) to authenticated;
