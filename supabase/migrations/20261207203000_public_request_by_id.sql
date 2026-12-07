-- Publieke detaillezing voor gedeelde ritlinks, zonder de tabel breder open te zetten.
-- De functie geeft alleen de openbare kolommen terug en nooit de exacte adressen.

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
  created_at timestamptz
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
    r.created_at
  from public.requests r
  where r.id = _id
    and r.status in ('open', 'claimed');
$$;

revoke all on function public.get_public_request(uuid) from public;
grant execute on function public.get_public_request(uuid) to anon, authenticated;
