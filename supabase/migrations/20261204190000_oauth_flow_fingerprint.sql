-- Vangnet: koppel een OAuth-flow aan een korte browserfingerprint.

alter table public.oauth_flows
  add column if not exists fingerprint text;

create index if not exists oauth_flows_fingerprint_idx
  on public.oauth_flows (fingerprint, created_at desc);

drop function if exists public.create_oauth_flow(text, text);

create or replace function public.create_oauth_flow(_verifier text, _next_path text, _fingerprint text default null)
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

  insert into public.oauth_flows (verifier, next_path, fingerprint)
  values (_verifier, _next_path, _fingerprint)
  returning id into flow_id;

  return flow_id;
end;
$$;

create or replace function public.consume_oauth_flow_by_fingerprint(_fingerprint text)
returns table (verifier text, next_path text)
language sql
security definer
set search_path = ''
as $$
  update public.oauth_flows f
  set used_at = now()
  where f.id = (
    select o.id
    from public.oauth_flows o
    where o.fingerprint = _fingerprint
      and o.used_at is null
      and o.expires_at > now()
    order by o.created_at desc
    limit 1
  )
  returning f.verifier, f.next_path;
$$;

revoke all on function public.create_oauth_flow(text, text, text) from public, anon, authenticated;
revoke all on function public.consume_oauth_flow_by_fingerprint(text) from public, anon, authenticated;
grant execute on function public.create_oauth_flow(text, text, text) to anon, authenticated;
grant execute on function public.consume_oauth_flow_by_fingerprint(text) to anon, authenticated;
