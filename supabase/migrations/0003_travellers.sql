-- Travellers shown on the home page (name + cropped photo), editable by trip admins.

create table public.travellers (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  name text not null,
  photo_path text,                       -- path inside the public 'avatars' bucket
  position double precision not null default 0,
  created_at timestamptz not null default now()
);
create index travellers_order on public.travellers (trip_id, position);

alter table public.travellers enable row level security;
create policy "travellers readable by everyone" on public.travellers for select using (true);
create policy "travellers insert admin" on public.travellers for insert with check (public.is_trip_admin(trip_id));
create policy "travellers update admin" on public.travellers for update
  using (public.is_trip_admin(trip_id)) with check (public.is_trip_admin(trip_id));
create policy "travellers delete admin" on public.travellers for delete using (public.is_trip_admin(trip_id));

insert into public.travellers (trip_id, name, position)
select t.id, 'Traveller ' || n, n * 1000
from public.trips t, generate_series(1, 5) n
where not exists (select 1 from public.travellers x where x.trip_id = t.id);

-- Public bucket (avatars are shown to everyone); object path = <trip_id>/<file>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/*'])
on conflict (id) do nothing;

create policy "avatars read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars admin insert" on storage.objects for insert
  with check (bucket_id = 'avatars' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
create policy "avatars admin update" on storage.objects for update
  using (bucket_id = 'avatars' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
create policy "avatars admin delete" on storage.objects for delete
  using (bucket_id = 'avatars' and public.is_trip_admin(((storage.foldername(name))[1])::uuid));
