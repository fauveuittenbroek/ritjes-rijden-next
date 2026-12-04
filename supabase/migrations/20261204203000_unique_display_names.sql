-- Unieke, case-insensitieve weergavenamen.

update public.profiles
set display_name = btrim(display_name)
where display_name <> btrim(display_name);

with ranked as (
  select
    id,
    btrim(display_name) as name,
    row_number() over (
      partition by lower(btrim(display_name))
      order by created_at nulls first, id
    ) as position
  from public.profiles
  where btrim(display_name) <> ''
)
update public.profiles p
set display_name = left(r.name, 40) || ' ' || r.id::text
from ranked r
where p.id = r.id and r.position > 1;

create unique index if not exists profiles_display_name_unique_idx
  on public.profiles (lower(btrim(display_name)))
  where btrim(display_name) <> '';

create or replace function public.display_name_available(_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    btrim(coalesce(_name, '')) <> ''
    and not exists (
      select 1
      from public.profiles p
      where lower(btrim(p.display_name)) = lower(btrim(_name))
        and (auth.uid() is null or p.id <> auth.uid())
    );
$$;

revoke all on function public.display_name_available(text) from public, anon, authenticated;
grant execute on function public.display_name_available(text) to anon, authenticated;
