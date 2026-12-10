-- Phu Quoc trip: trips, profiles, per-trip roles, super admins.
-- Run in Supabase Dashboard -> SQL Editor (or `supabase db push`).

create type public.trip_role as enum ('admin', 'member');

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  location text,
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  created_at timestamptz not null default now()
);

-- Per-trip role mapping (the "admin database").
create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  role public.trip_role not null default 'member',
  primary key (user_id, trip_id)
);

-- Emails that are admin of ALL trips (current and future).
create table public.super_admins (email text primary key);
insert into public.super_admins (email) values ('praveensonare007@gmail.com');

-- ---------- helper functions ----------
-- Only counts super admins whose email is confirmed.
create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from auth.users u
    join public.super_admins s on lower(s.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;

create or replace function public.is_trip_admin(p_trip uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_super_admin() or exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and trip_id = p_trip and role = 'admin'
  );
$$;

-- New user -> profile + 'member' on every trip.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  insert into public.user_roles (user_id, trip_id, role)
  select new.id, t.id, 'member' from public.trips t;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- row level security ----------
alter table public.trips enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.super_admins enable row level security; -- no policies = no access

create policy "trips readable by everyone" on public.trips for select using (true);
create policy "trips insert super admin" on public.trips for insert with check (public.is_super_admin());
create policy "trips update admin" on public.trips for update
  using (public.is_trip_admin(id)) with check (public.is_trip_admin(id));
create policy "trips delete super admin" on public.trips for delete using (public.is_super_admin());

create policy "profiles read own or admin" on public.profiles for select
  using (id = auth.uid() or public.is_super_admin());
create policy "profiles update own" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

create policy "roles read own or admin" on public.user_roles for select
  using (user_id = auth.uid() or public.is_trip_admin(trip_id));
create policy "roles insert admin" on public.user_roles for insert with check (public.is_trip_admin(trip_id));
create policy "roles update admin" on public.user_roles for update
  using (public.is_trip_admin(trip_id)) with check (public.is_trip_admin(trip_id));
create policy "roles delete admin" on public.user_roles for delete using (public.is_trip_admin(trip_id));

-- ---------- seed the one trip ----------
insert into public.trips (slug, title, location, start_date, end_date)
values ('phu-quoc-2026', 'Phu Quoc Trip', 'Phu Quoc, Vietnam', '2026-12-13', '2026-12-17');
