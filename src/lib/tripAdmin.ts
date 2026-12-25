import type { SupabaseClient } from "@supabase/supabase-js";
import { BUCKET, ICON_BUCKET } from "./media";
import { removePhotoIfUnused } from "./travellers";
import type { Trip } from "./useTrip";

/** Public link of a trip's picture, or null. */
export const tripIconUrl = (sb: SupabaseClient, trip: Pick<Trip, "icon_path">) =>
  trip.icon_path ? sb.storage.from(ICON_BUCKET).getPublicUrl(trip.icon_path).data.publicUrl : null;

/** Saves a newly cropped trip picture (or removes it), deleting the old file. Returns the columns to store. */
export async function saveTripIcon(
  sb: SupabaseClient,
  tripId: string,
  old: string | null | undefined,
  change: { blob: Blob; credit: Trip["icon_credit"] } | "remove",
): Promise<Pick<Trip, "icon_path" | "icon_credit">> {
  let icon_path: string | null = null;
  let icon_credit: Trip["icon_credit"] = null;
  if (change !== "remove") {
    icon_path = `${tripId}/trip-${crypto.randomUUID()}.jpg`; // new name each time, so no stale cache
    const { error } = await sb.storage.from(ICON_BUCKET).upload(icon_path, change.blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw error;
    icon_credit = change.credit ?? null;
  }
  const { error } = await sb.from("trips").update({ icon_path, icon_credit }).eq("id", tripId);
  if (error) {
    if (icon_path) await sb.storage.from(ICON_BUCKET).remove([icon_path]);
    throw /icon_path|icon_credit|schema cache/i.test(error.message)
      ? new Error("Trip pictures need a one-time database update (supabase/migrations/0015_trip_icons_and_delete.sql).")
      : error;
  }
  if (old) await sb.storage.from(ICON_BUCKET).remove([old]);
  return { icon_path, icon_credit };
}
const chunks = <T,>(xs: T[], n = 500) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

/**
 * Deletes a trip with everything in it: its cards, activities, uploads (files too), card and trip pictures and
 * travellers. Traveller photos still shown on another trip are kept. The database rows go first, in one step (they
 * cascade from the trip), so a refused delete never loses any files; the files are cleared afterwards.
 */
export async function deleteTrip(sb: SupabaseClient, trip: Trip) {
  const { data: allowed } = await sb.rpc("is_trip_admin", { p_trip: trip.id });
  if (!allowed) throw new Error("Only an admin of this trip can delete it.");
  const [media, stations, todos, travellers] = await Promise.all([
    sb.from("station_media").select("path").eq("trip_id", trip.id),
    sb.from("stations").select("icon_path").eq("trip_id", trip.id),
    sb.from("station_todos").select("icon_path").eq("trip_id", trip.id),
    sb.from("travellers").select("id, photo_path").eq("trip_id", trip.id),
  ]);
  const files = (media.data ?? []).flatMap((m) => (m.path ? [m.path as string] : []));
  const icons = [...(stations.data ?? []), ...(todos.data ?? []), trip].flatMap((r) => (r.icon_path ? [r.icon_path as string] : []));

  const { error } = await sb.from("trips").delete().eq("id", trip.id).select("id").single();
  if (error) throw new Error(/0 rows|no rows|PGRST116/i.test(error.message + (error.code ?? "")) ? "Only the super admin can delete trips until the database update (0015) is applied." : error.message);

  // The rows are gone; clear the files (best effort: a leftover file is harmless).
  for (const c of chunks(files)) await sb.storage.from(BUCKET).remove(c);
  for (const c of chunks(icons)) await sb.storage.from(ICON_BUCKET).remove(c);
  for (const t of travellers.data ?? []) await removePhotoIfUnused(sb, t.photo_path as string | null);
}
