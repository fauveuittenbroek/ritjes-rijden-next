-- Afgeronde ritten een eigen status geven en deelnemers toegang houden.
-- Geaccepteerde ritten verdwijnen uit het openbare overzicht (app-filter);
-- afgeronde ritten zijn niet meer openbaar op te vragen, alleen voor deelnemers.

alter table public.requests
  add column if not exists released_at timestamptz;

do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.requests'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.requests drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.requests
  add constraint requests_status_check
    check (status in ('open', 'claimed', 'completed')),
  add constraint requests_status_claimed_by_check
    check (
      (status = 'open' and claimed_by is null)
      or (status in ('claimed', 'completed') and claimed_by is not null)
    );

update public.requests r
set status = 'completed'
from public.request_completions c
where c.request_id = r.id
  and r.status = 'claimed';

create or replace function public.mark_request_completed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.requests
  set status = 'completed'
  where id = new.request_id
    and status = 'claimed';
  return new;
end;
$$;

revoke all on function public.mark_request_completed() from public, anon, authenticated;

drop trigger if exists request_completions_mark_request_completed on public.request_completions;
create trigger request_completions_mark_request_completed
after insert on public.request_completions
for each row execute function public.mark_request_completed();

create or replace function public.complete_request(_id uuid)
returns public.request_completions
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.request_completions;
  request_creator uuid;
  request_claimer uuid;
  request_status text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select r.created_by, r.claimed_by, r.status
    into request_creator, request_claimer, request_status
  from public.requests r
  where r.id = _id
  for update;

  if not found then
    raise exception 'Request not found' using errcode = '42501';
  end if;
  if request_status not in ('claimed', 'completed') then
    raise exception 'Only a claimed request can be completed' using errcode = '42501';
  end if;
  if auth.uid() <> request_creator and auth.uid() <> request_claimer then
    raise exception 'Only the creator or rider can complete this request' using errcode = '42501';
  end if;

  insert into public.request_completions (request_id, completed_by)
  values (_id, auth.uid())
  on conflict (request_id) do nothing
  returning * into result;

  if not found then
    select * into result from public.request_completions where request_id = _id;
    return result;
  end if;

  insert into public.request_events (request_id, event_type, actor_id, actor_email, request_title)
  values (
    _id, 'completed', auth.uid(),
    (select email from auth.users where id = auth.uid()),
    coalesce((select coalesce(r.item_description, r.bestemming) from public.requests r where r.id = _id), 'Rit afgerond')
  );

  return result;
end;
$$;

create or replace function public.submit_review(_request_id uuid, _rating integer, _comment text)
returns public.request_reviews
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.request_reviews;
  request_creator uuid;
  request_claimer uuid;
  request_status text;
  target_reviewee uuid;
  cleaned_comment text := nullif(btrim(coalesce(_comment, '')), '');
  reviewer_display_name text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if _rating is null or _rating < 1 or _rating > 5 then
    raise exception 'A rating between 1 and 5 is required' using errcode = '22023';
  end if;
  if cleaned_comment is not null and char_length(cleaned_comment) > 1000 then
    raise exception 'A review may contain at most 1000 characters' using errcode = '22023';
  end if;

  select r.created_by, r.claimed_by, r.status
    into request_creator, request_claimer, request_status
  from public.requests r
  where r.id = _request_id;

  if not found then
    raise exception 'Request not found' using errcode = '42501';
  end if;
  if request_status not in ('claimed', 'completed') then
    raise exception 'Reviews are possible after the ride is completed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.request_completions c where c.request_id = _request_id) then
    raise exception 'The ride must be completed before reviewing' using errcode = '42501';
  end if;

  if auth.uid() = request_creator then
    target_reviewee := request_claimer;
  elsif auth.uid() = request_claimer then
    target_reviewee := request_creator;
  else
    raise exception 'Only participants can review this ride' using errcode = '42501';
  end if;

  select coalesce(nullif(btrim(p.display_name), ''), split_part(u.email, '@', 1), 'Gebruiker')
    into reviewer_display_name
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id = auth.uid();

  insert into public.request_reviews (request_id, reviewer_id, reviewee_id, reviewer_name, rating, comment)
  values (_request_id, auth.uid(), target_reviewee, reviewer_display_name, _rating, cleaned_comment)
  on conflict (request_id, reviewer_id) do update set
    rating = excluded.rating,
    comment = excluded.comment,
    reviewer_name = excluded.reviewer_name,
    created_at = now()
  returning * into result;

  insert into public.request_events (request_id, event_type, actor_id, actor_email, request_title)
  values (
    _request_id, 'reviewed', auth.uid(),
    (select email from auth.users where id = auth.uid()),
    coalesce((select coalesce(r.item_description, r.bestemming) from public.requests r where r.id = _request_id), 'Beoordeling')
  );

  return result;
end;
$$;

create or replace function public.get_request_addresses(_id uuid)
returns table (ophaaladres text, afleveradres text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.ophaaladres, r.afleveradres
  from public.requests r
  where r.id = _id
    and auth.uid() is not null
    and (
      r.created_by = auth.uid()
      or (r.status in ('claimed', 'completed') and r.claimed_by = auth.uid())
    );
$$;

create or replace function public.release_request(_id uuid)
returns public.requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.requests;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  update public.requests r
  set status = 'open', claimed_by = null, released_at = now()
  where r.id = _id
    and r.status = 'claimed'
    and (r.claimed_by = auth.uid() or r.created_by = auth.uid())
  returning r.* into result;

  if not found then
    raise exception 'Request unavailable or not permitted' using errcode = '42501';
  end if;

  delete from public.ride_handshakes where request_id = _id;

  insert into public.request_events (request_id, event_type, actor_id, actor_email, request_title)
  values (
    _id, 'released', auth.uid(),
    (select email from auth.users where id = auth.uid()),
    coalesce(result.item_description, result.bestemming)
  );

  return result;
end;
$$;

revoke all on function public.complete_request(uuid) from public, anon, authenticated;
revoke all on function public.submit_review(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.get_request_addresses(uuid) from public, anon, authenticated;
revoke all on function public.release_request(uuid) from public, anon, authenticated;

grant execute on function public.complete_request(uuid) to authenticated;
grant execute on function public.submit_review(uuid, integer, text) to authenticated;
grant execute on function public.get_request_addresses(uuid) to authenticated;
grant execute on function public.release_request(uuid) to authenticated;

drop policy if exists requests_select_participant on public.requests;
create policy requests_select_participant on public.requests
  for select to authenticated
  using (
    hidden_at is null
    and (created_by = auth.uid() or claimed_by = auth.uid())
  );

notify pgrst, 'reload schema';
