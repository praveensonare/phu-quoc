-- Itinerary details per activity: end of its time window, how you get there, and walking/logistics notes.
alter table public.station_todos
  add column if not exists due_end_time time,
  add column if not exists transport text check (transport in ('plane','car','cable_car','walk','train','buggy','cycle')),
  add column if not exists logistics text;
