-- A picture per trip (shown on its home-page card), and trip admins may delete their trip.
alter table public.trips add column if not exists icon_path text;    -- inside the public 'station-icons' bucket: <trip_id>/trip-<uuid>.jpg
alter table public.trips add column if not exists icon_credit jsonb;  -- { author, license, source } when picked from the web

drop policy if exists "trips delete super admin" on public.trips;
drop policy if exists "trips delete admin" on public.trips;
create policy "trips delete admin" on public.trips for delete using (public.is_trip_admin(id));
