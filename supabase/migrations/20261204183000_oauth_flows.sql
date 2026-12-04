-- Eenmalige OAuth-flows: verifier staat server-side, niet in een cookie.

create table if not exists public.oauth_flows (
  id uuid primary key default gen_random_uuid(),
  verifier text not null,
  next_path text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes',
  used_at timestamptz
);

create index if not exists oauth_flows_expires_idx on public.oauth_flows (expires_at);

alter table public.oauth_flows enable row level security;
revoke all on public.oauth_flows from public, anon, authenticated;

create or replace function public.create_oauth_flow(_verifier text, _next_path text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  flow_id uuid;
begin
  if _verifier is null or length(_verifier) < 32 or length(_verifier) > 200 then
    raise exception 'Invalid OAuth verifier' using errcode = '22023';
  end if;

  insert into public.oauth_flows (verifier, next_path)
  values (_verifier, _next_path)
  returning id into flow_id;

  return flow_id;
end;
$$;

create or replace function public.consume_oauth_flow(_flow_id uuid)
returns table (verifier text, next_path text)
language sql
security definer
set search_path = ''
as $$
  update public.oauth_flows f
  set used_at = now()
  where f.id = _flow_id
    and f.used_at is null
    and f.expires_at > now()
  returning f.verifier, f.next_path;
$$;

revoke all on function public.create_oauth_flow(text, text) from public, anon, authenticated;
revoke all on function public.consume_oauth_flow(uuid) from public, anon, authenticated;
grant execute on function public.create_oauth_flow(text, text) to anon, authenticated;
grant execute on function public.consume_oauth_flow(uuid) to anon, authenticated;
