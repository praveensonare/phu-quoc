-- When each to-do activity happens (local date and time at the place).
alter table public.station_todos
  add column if not exists due_date date,
  add column if not exists due_time time;
