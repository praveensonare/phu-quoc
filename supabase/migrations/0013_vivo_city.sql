-- Vivo City trip (Singapore). Start and Finish cards come from the trips trigger (0002).
-- Trips are listed by start date; admins can change the dates with "Edit trip" on the home page.
insert into public.trips (slug, title, location, start_date, end_date)
values ('vivo-city', 'Vivo City', 'Singapore', '2026-12-25', '2026-12-25')
on conflict (slug) do nothing;

-- Everyone keeps their Phu Quoc role (admins stay admins) on this trip too.
insert into public.user_roles (user_id, trip_id, role)
select r.user_id, t.id, r.role
from public.user_roles r
join public.trips pq on pq.id = r.trip_id and pq.slug = 'phu-quoc-2026'
join public.trips t on t.slug = 'vivo-city'
on conflict (user_id, trip_id) do nothing;
