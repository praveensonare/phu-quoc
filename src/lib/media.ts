import type { SupabaseClient } from "@supabase/supabase-js";
import { detailColumns, type Details } from "./capture";

export const BUCKET = "trip-media";
export const ICON_BUCKET = "station-icons";

/** Shrinks large phone photos before upload (keeps GIFs / unsupported formats as-is). */
async function compressImage(file: File, max = 1600): Promise<Blob> {
  if (file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    return await new Promise((r) => c.toBlob((b) => r(b ?? file), "image/jpeg", 0.82));
  } catch {
    return file;
  }
}

/** Uploads to Storage and records the path in station_media. */
export async function uploadMedia(
  sb: SupabaseClient,
  tripId: string,
  stationId: string,
  file: File,
  opts: { todoId?: string; caption?: string; details?: Details } = {},
) {
  const isImage = file.type.startsWith("image/");
  const body = isImage ? await compressImage(file) : file;
  const ext = isImage && body !== file ? "jpg" : (file.name.split(".").pop() || "bin").toLowerCase();
  const path = `${tripId}/${stationId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, body, { contentType: body.type || file.type });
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
