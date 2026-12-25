import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_TRIP_SLUG } from "./currentTrip";
import { AVATAR_BUCKET } from "./useTravellers";

/**
 * Gives a trip the same travellers as Phú Quốc (names, photos, order) when it has none yet.
 * The photos are shared, not copied; see removePhotoIfUnused. Returns how many were added.
 */
export async function copyTravellersFromPhuQuoc(sb: SupabaseClient, toTripId: string): Promise<number> {
  const { data: pq } = await sb.from("trips").select("id").eq("slug", DEFAULT_TRIP_SLUG).maybeSingle();
  if (!pq || pq.id === toTripId) return 0;
  const { count } = await sb.from("travellers").select("id", { count: "exact", head: true }).eq("trip_id", toTripId);
  if (count) return 0; // already has travellers: never duplicate
  const { data: src } = await sb.from("travellers").select("name, photo_path, position").eq("trip_id", pq.id).order("position");
  if (!src?.length) return 0;
  const { error } = await sb.from("travellers").insert(src.map((t) => ({ ...t, trip_id: toTripId })));
  if (error) throw error;
  return src.length;
}

/** Deletes a traveller photo only when no traveller (in any trip) still shows it. */
export async function removePhotoIfUnused(sb: SupabaseClient, path: string | null, exceptTravellerId?: string) {
  if (!path) return;
  let q = sb.from("travellers").select("id", { count: "exact", head: true }).eq("photo_path", path);
  if (exceptTravellerId) q = q.neq("id", exceptTravellerId);
  const { count, error } = await q;
  if (!error && !count) await sb.storage.from(AVATAR_BUCKET).remove([path]);
}
