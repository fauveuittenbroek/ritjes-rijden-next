-- Store public route preview images separately from private request photos.

alter table public.requests
  add column if not exists route_map_path text;

grant select (route_map_path) on public.requests to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('route-maps', 'route-maps', true, 300000, array['image/webp'])
on conflict (id) do update
set public = true,
    file_size_limit = 300000,
    allowed_mime_types = array['image/webp'];

drop policy if exists route_maps_public_select on storage.objects;
create policy route_maps_public_select
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'route-maps');
