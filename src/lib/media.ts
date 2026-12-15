import type { SupabaseClient } from "@supabase/supabase-js";
import { detailColumns, type Details } from "./capture";
import { compressImage, compressVideo } from "./compress";

export const BUCKET = "trip-media";
export const ICON_BUCKET = "station-icons";
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // the storage bucket's per-file limit

/** Uploads to Storage and records the path in station_media. */
export async function uploadMedia(
  sb: SupabaseClient,
  tripId: string,
  stationId: string,
  file: File,
  opts: { todoId?: string; caption?: string; details?: Details; onStage?: (stage: "compress" | "upload", progress?: number) => void } = {},
) {
  const isImage = file.type.startsWith("image/");
  opts.onStage?.("compress");
  const { blob, ext, type } = isImage ? await compressImage(file) : await compressVideo(file, (p) => opts.onStage?.("compress", p));
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error("too large");
  opts.onStage?.("upload");
  const path = `${tripId}/${stationId}/${crypto.randomUUID()}.${ext}`;
  // Files never change once uploaded, so browsers may cache them for a long time.
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: type || file.type, cacheControl: "31536000" });
  if (error) throw error;
  const { error: dbErr } = await sb
    .from("station_media")
    .insert({
      station_id: stationId,
      trip_id: tripId,
      kind: isImage ? "image" : "video",
      path,
      todo_id: opts.todoId ?? null,
      caption: opts.caption || null,
      ...detailColumns(opts.details ?? {}),
    });
  if (dbErr) throw dbErr;
}

export async function deleteMedia(sb: SupabaseClient, items: { id: string; path: string | null }[]) {
  if (!items.length) return;
  const paths = items.flatMap((m) => (m.path ? [m.path] : []));
  if (paths.length) await sb.storage.from(BUCKET).remove(paths);
  await sb.from("station_media").delete().in("id", items.map((m) => m.id));
}

/** Position for a new station inserted after index i (midpoint of its neighbours). */
export function positionAfter(stations: { position: number }[], i: number) {
  return (stations[i].position + stations[i + 1].position) / 2;
}
