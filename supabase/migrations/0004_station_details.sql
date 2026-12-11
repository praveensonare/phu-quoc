-- Station icon, ETA (local wall-clock date + time), and automatic "actual" time.

alter table public.stations
  add column icon_path text,                -- path inside the public 'station-icons' bucket
  add column icon_credit jsonb,             -- {author, license, source} when the icon came from the web
  add column eta_date date,
  add column eta_time time,
  add column last_activity_at timestamptz;  -- "actual": last edit / upload on this station

-- Stamp last_activity_at when a station is created or its details change (not when it is only re-ordered).
create or replace function public.stations_touch() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.kind = 'station' then new.last_activity_at := now(); end if;
    return new;
  end if;
  if new.name is distinct from old.name
     or new.description is distinct from old.description
     or new.lat is distinct from old.lat
     or new.lng is distinct from old.lng
     or new.icon_path is distinct from old.icon_path
     or new.eta_date is distinct from old.eta_date
     or new.eta_time is distinct from old.eta_time then
    new.last_activity_at := now();
  end if;
  return new;
end $$;

create trigger stations_touch_trg before insert or update on public.stations
  for each row execute function public.stations_touch();

-- Uploading or removing a photo/video also counts as activity.
create or replace function public.media_touch_station() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.stations set last_activity_at = now() where id = coalesce(new.station_id, old.station_id);
  return null;
end $$;

create trigger media_touch_trg after insert or delete on public.station_media
  for each row execute function public.media_touch_station();

-- Public bucket for station icons.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('station-icons', 'station-icons', true, 5242880, array['image/*'])
on conflict (id) do nothing;

create policy "station icons read" on storage.objects for select using (bucket_id = 'station-icons');
create policy "station icons admin insert" on storage.objects for insert
  with check (bucket_id = 'station-icons' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
create policy "station icons admin update" on storage.objects for update
  using (bucket_id = 'station-icons' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
create policy "station icons admin delete" on storage.objects for delete
  using (bucket_id = 'station-icons' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
