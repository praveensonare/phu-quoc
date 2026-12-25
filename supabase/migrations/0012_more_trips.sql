-- More trips alongside Phu Quoc. Each gets its Start and Finish cards from the trips trigger (0002).
-- Dates and locations are a starting point: admins can change them with "Edit trip" on the home page.
insert into public.trips (slug, title, location, start_date, end_date) values
  ('christmas-eve-2026', 'Christmas Eve', 'Singapore', '2026-12-24', '2026-12-24'),
  ('buddha-relic-temple', 'Buddha Relic Temple', 'Singapore', '2026-12-25', '2026-12-25'),
  ('merlion-raffles-place', 'Merlion and Raffles Place', 'Singapore', '2026-12-25', '2026-12-25')
on conflict (slug) do nothing;

-- Everyone keeps the role they have on the Phu Quoc trip (admins stay admins) on the new trips too.
insert into public.user_roles (user_id, trip_id, role)
select r.user_id, t.id, r.role
from public.user_roles r
join public.trips pq on pq.id = r.trip_id and pq.slug = 'phu-quoc-2026'
cross join public.trips t
where t.slug in ('christmas-eve-2026', 'buddha-relic-temple', 'merlion-raffles-place')
on conflict (user_id, trip_id) do nothing;
