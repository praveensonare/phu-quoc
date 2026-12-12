-- Activities are sub-stations of a station (one level only: they own no children).
-- They may have their own map location, and "water taxi" joins the transport modes.
alter table public.station_todos
  add column if not exists lat double precision,
  add column if not exists lng double precision;

do $$
declare r record;
begin
  for r in
    select conrelid::regclass as tbl, conname
    from pg_constraint
    where contype = 'c'
      and conrelid in ('public.stations'::regclass, 'public.station_todos'::regclass)
      and pg_get_constraintdef(oid) like '%transport%'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

alter table public.stations
  add constraint stations_transport_check
  check (transport in ('plane','car','cable_car','walk','train','buggy','cycle','water_taxi'));
alter table public.station_todos
  add constraint station_todos_transport_check
  check (transport is null or transport in ('plane','car','cable_car','walk','train','buggy','cycle','water_taxi'));
