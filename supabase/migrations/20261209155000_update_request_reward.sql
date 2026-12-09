-- Vergoeding van een open verzoek direct aanpassen door de plaatser.

create or replace function public.update_request_reward(_id uuid, _reward numeric)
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
  if _reward is not null and (_reward < 0 or _reward > 10000) then
    raise exception 'Reward must be between 0 and 10000' using errcode = '22023';
  end if;

  update public.requests r
  set reward = _reward
  where r.id = _id
    and r.status = 'open'
    and r.created_by = auth.uid()
  returning r.* into result;

  if not found then
    raise exception 'Request unavailable or not permitted' using errcode = '42501';
  end if;

  insert into public.request_events (request_id, event_type, actor_id, actor_email, request_title)
  values (
    _id, 'edited', auth.uid(),
    (select email from auth.users where id = auth.uid()),
    coalesce(result.item_description, result.bestemming, 'Rit')
  );

  return result;
end;
$$;

revoke all on function public.update_request_reward(uuid, numeric) from public, anon, authenticated;
grant execute on function public.update_request_reward(uuid, numeric) to authenticated;
