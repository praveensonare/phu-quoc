-- Actual time: when we were really at a stop or did an activity (local wall-clock date + time at the place).
-- Picked automatically from the device's clock with the first photo, video or note added there,
-- or set by hand in the builder. Replaces showing "last edited" as the actual time.

alter table public.stations add column if not exists actual_date date;
alter table public.stations add column if not exists actual_time time;
alter table public.station_todos add column if not exists actual_date date;
alter table public.station_todos add column if not exists actual_time time;

-- Fill in trips so far: the earliest thing added to each stop (any of its activities too) / each activity.
with first_media as (
  select distinct on (station_id) station_id, taken_date, taken_time
  from public.station_media where taken_date is not null
  order by station_id, taken_date, taken_time nulls last, created_at
)
update public.stations s set actual_date = f.taken_date, actual_time = f.taken_time
from first_media f where f.station_id = s.id and s.actual_date is null;

with first_media as (
  select distinct on (todo_id) todo_id, taken_date, taken_time
  from public.station_media where todo_id is not null and taken_date is not null
  order by todo_id, taken_date, taken_time nulls last, created_at
)
update public.station_todos t set actual_date = f.taken_date, actual_time = f.taken_time
from first_media f where f.todo_id = t.id and t.actual_date is null;

-- From now on: the first memory added to a stop or activity stamps its actual time (when none is set yet).
create or replace function public.media_set_actual() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.taken_date is null then return null; end if;
  update public.stations set actual_date = new.taken_date, actual_time = new.taken_time
    where id = new.station_id and actual_date is null;
  if new.todo_id is not null then
    update public.station_todos set actual_date = new.taken_date, actual_time = new.taken_time
      where id = new.todo_id and actual_date is null;
  end if;
  return null;
end $$;

drop trigger if exists media_set_actual_trg on public.station_media;
create trigger media_set_actual_trg after insert on public.station_media
  for each row execute function public.media_set_actual();

notify pgrst, 'reload schema';
