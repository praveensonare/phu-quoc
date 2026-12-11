-- Details stored with every uploaded item: title, description, where and when it was captured.
alter table public.station_media
  add column if not exists title text,
  add column if not exists description text,
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists loc_source text check (loc_source in ('device','station')),
  add column if not exists taken_date date,
  add column if not exists taken_time time;
