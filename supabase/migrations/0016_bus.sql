-- Bus as a way of getting to a stop or an activity.
alter table public.stations drop constraint if exists stations_transport_check;
alter table public.stations
  add constraint stations_transport_check
  check (transport in ('plane','car','cable_car','walk','train','buggy','cycle','water_taxi','bus'));
alter table public.station_todos drop constraint if exists station_todos_transport_check;
alter table public.station_todos
  add constraint station_todos_transport_check
  check (transport is null or transport in ('plane','car','cable_car','walk','train','buggy','cycle','water_taxi','bus'));
