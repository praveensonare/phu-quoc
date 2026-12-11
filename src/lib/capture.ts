import { getPosition } from "./geo";

type Where = { lat: number | null; lng: number | null };

const p2 = (n: number) => String(n).padStart(2, "0");

/** The device's local date and time, as plain strings (no time zone). */
export function localStamp(d = new Date()) {
  return {
    taken_date: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`,
    taken_time: `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`,
  };
}

/** Device location if allowed, otherwise the station's own location. */
export async function whereAmI(station: Where): Promise<{ lat: number | null; lng: number | null; loc_source: "device" | "station" | null }> {
  try {
    const p = await getPosition();
    return { lat: p.lat, lng: p.lng, loc_source: "device" };
  } catch {
    return station.lat != null && station.lng != null
      ? { lat: station.lat, lng: station.lng, loc_source: "station" }
      : { lat: null, lng: null, loc_source: null };
  }
}

export type Details = { title?: string; description?: string; stamp?: ReturnType<typeof localStamp>; where?: Awaited<ReturnType<typeof whereAmI>> };

/** Columns to store with a media row. */
export const detailColumns = (d: Details) => ({
  title: d.title?.trim() || null,
  description: d.description?.trim() || null,
  ...(d.stamp ?? localStamp()),
  lat: d.where?.lat ?? null,
  lng: d.where?.lng ?? null,
  loc_source: d.where?.loc_source ?? null,
});
