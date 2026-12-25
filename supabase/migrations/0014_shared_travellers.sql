-- The same family on every trip: each trip without travellers gets Phu Quoc's (names, photos, order).
-- Photos are shared, not copied; the app deletes a photo only when no traveller in any trip still uses it.
insert into public.travellers (trip_id, name, photo_path, position)
select t.id, src.name, src.photo_path, src.position
from public.trips t
join public.trips pq on pq.slug = 'phu-quoc-2026'
join public.travellers src on src.trip_id = pq.id
where t.id <> pq.id
  and not exists (select 1 from public.travellers x where x.trip_id = t.id);
