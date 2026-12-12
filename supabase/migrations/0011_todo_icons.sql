-- Each activity (sub-station) can have a card icon, stored in the public station-icons bucket.
alter table public.station_todos
  add column if not exists icon_path text,
  add column if not exists icon_credit jsonb;
