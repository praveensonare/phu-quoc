-- Stations (trip workflow) + media. Every trip always has a Start and a Finish station.

create type public.station_kind as enum ('start', 'station', 'finish');

create table public.stations (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  kind public.station_kind not null default 'station',
  position double precision not null,           -- ordering; insert-between uses the midpoint
  name text not null,
  description text,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) default auth.uid()
);
create unique index stations_one_start on public.stations (trip_id) where kind = 'start';
create unique index stations_one_finish on public.stations (trip_id) where kind = 'finish';
create index stations_order on public.stations (trip_id, position);

create table public.station_media (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  kind text not null check (kind in ('image', 'video')),
  path text not null,                            -- path inside the trip-media bucket
  created_at timestamptz not null default now(),
  uploaded_by uuid references auth.users(id) default auth.uid()
);
create index station_media_station on public.station_media (station_id);

-- Start + Finish are created automatically for every trip (existing and new).
create or replace function public.create_trip_endpoints() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.stations (trip_id, kind, position, name)
  values (new.id, 'start', 0, 'Start'), (new.id, 'finish', 1000000, 'Finish');
  return new;
end $$;
create trigger trips_create_endpoints after insert on public.trips
  for each row execute function public.create_trip_endpoints();

insert into public.stations (trip_id, kind, position, name)
select t.id, 'start', 0, 'Start' from public.trips t
where not exists (select 1 from public.stations s where s.trip_id = t.id and s.kind = 'start');
insert into public.stations (trip_id, kind, position, name)
select t.id, 'finish', 1000000, 'Finish' from public.trips t
where not exists (select 1 from public.stations s where s.trip_id = t.id and s.kind = 'finish');

-- ---------- row level security ----------
alter table public.stations enable row level security;
alter table public.station_media enable row level security;

create policy "stations readable by everyone" on public.stations for select using (true);
create policy "stations insert admin" on public.stations for insert
  with check (public.is_trip_admin(trip_id) and kind = 'station');
create policy "stations update admin" on public.stations for update
  using (public.is_trip_admin(trip_id)) with check (public.is_trip_admin(trip_id));
create policy "stations delete admin (not start/finish)" on public.stations for delete
  using (public.is_trip_admin(trip_id) and kind = 'station');

create policy "media readable by everyone" on public.station_media for select using (true);
create policy "media insert admin" on public.station_media for insert with check (public.is_trip_admin(trip_id));
create policy "media update admin" on public.station_media for update
  using (public.is_trip_admin(trip_id)) with check (public.is_trip_admin(trip_id));
create policy "media delete admin" on public.station_media for delete using (public.is_trip_admin(trip_id));

-- ---------- storage ----------
-- Private bucket; object path = <trip_id>/<station_id>/<file>. Viewing uses short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-media', 'trip-media', false, 52428800, array['image/*', 'video/*'])
on conflict (id) do nothing;

create policy "trip media read" on storage.objects for select using (bucket_id = 'trip-media');
create policy "trip media admin insert" on storage.objects for insert
  with check (bucket_id = 'trip-media' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
create policy "trip media admin update" on storage.objects for update
  using (bucket_id = 'trip-media' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
create policy "trip media admin delete" on storage.objects for delete
  using (bucket_id = 'trip-media' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
