import type { SupabaseClient } from "@supabase/supabase-js";
import { detailColumns, type Details } from "./capture";
import { compressImage, compressVideo, motionPhotoClip, type Compressed } from "./compress";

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
  const progress = (p: number) => opts.onStage?.("compress", p);
  opts.onStage?.("compress");
  let isImage = file.type.startsWith("image/");
  let out: Compressed | null = null;
  if (isImage) {
    // A motion photo keeps its movement: its clip goes up as a short video (if the browser can read it).
    const clip = await motionPhotoClip(file).catch(() => null);
    const moving = clip ? await compressVideo(clip, progress) : null;
    if (moving?.shrunk) {
      out = moving;
      isImage = false;
    }
  }
  out ??= isImage ? await compressImage(file) : await compressVideo(file, progress);
  const { blob, ext, type } = out;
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
