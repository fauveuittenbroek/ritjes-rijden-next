-- Voorbeeldritten (testritten) markeren en publiek beschikbaar maken.

alter table public.requests
  add column if not exists is_example boolean not null default false;

grant select (is_example) on public.requests to anon, authenticated;

drop function if exists public.get_public_request(uuid);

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
  is_urgent boolean,
  is_example boolean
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
    r.is_urgent,
    r.is_example
  from public.requests r
  where r.id = _id
    and r.status in ('open', 'claimed')
    and r.hidden_at is null;
$$;

revoke all on function public.get_public_request(uuid) from public;
grant execute on function public.get_public_request(uuid) to anon, authenticated;

-- Bestaande testritten van beheerders en vaste testaccounts als voorbeeld markeren.
update public.requests r
set is_example = true
from auth.users u
left join public.launch_testers t on t.email = lower(u.email)
left join public.admins a on a.user_id = u.id
where r.created_by = u.id
  and (t.email is not null or a.user_id is not null);
