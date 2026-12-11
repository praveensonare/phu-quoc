-- How travellers get TO a station from the previous one (Start has none).
alter table public.stations
  add column if not exists transport text not null default 'car'
  check (transport in ('plane','car','cable_car','walk','train','buggy','cycle'));
