-- To-do items per station. Each item can collect photos/videos and text notes (captions).

create table public.station_todos (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  text text not null,
  position double precision not null default 0,
  created_at timestamptz not null default now()
);
create index station_todos_station on public.station_todos (station_id, position);

-- Media rows can now belong to a to-do item, carry a caption, or be a text-only note.
alter table public.station_media
  add column todo_id uuid references public.station_todos(id) on delete cascade,
  add column caption text;
alter table public.station_media alter column path drop not null;
alter table public.station_media drop constraint station_media_kind_check;
alter table public.station_media add constraint station_media_kind_check check (kind in ('image', 'video', 'note'));
create index station_media_todo on public.station_media (todo_id);

alter table public.station_todos enable row level security;
create policy "todos readable by everyone" on public.station_todos for select using (true);
create policy "todos insert admin" on public.station_todos for insert with check (public.is_trip_admin(trip_id));
create policy "todos update admin" on public.station_todos for update
  using (public.is_trip_admin(trip_id)) with check (public.is_trip_admin(trip_id));
create policy "todos delete admin" on public.station_todos for delete using (public.is_trip_admin(trip_id));

-- Changing a to-do counts as activity on the station ("actual" time).
create trigger todos_touch_trg after insert or update or delete on public.station_todos
  for each row execute function public.media_touch_station();
