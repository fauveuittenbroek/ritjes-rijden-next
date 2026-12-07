-- Woonplaats voor de wachtlijst, zodat de launch per buurt/regio kan worden opgezet.

alter table public.launch_waitlist
  add column if not exists woonplaats text;

alter table public.launch_waitlist
  add constraint launch_waitlist_woonplaats_length
  check (woonplaats is null or char_length(woonplaats) between 2 and 100);

revoke insert on public.launch_waitlist from anon, authenticated;
grant insert (email, woonplaats, consented) on public.launch_waitlist to anon, authenticated;

drop policy if exists launch_waitlist_public_insert on public.launch_waitlist;
create policy launch_waitlist_public_insert on public.launch_waitlist
  for insert to anon, authenticated
  with check (
    consented is true
    and email = lower(btrim(email))
    and char_length(email) between 5 and 254
    and position('@' in email) > 1
    and position('.' in split_part(email, '@', 2)) > 1
    and position('@' in email) < char_length(email) - 3
    and woonplaats is not null
    and char_length(btrim(woonplaats)) between 2 and 100
  );
