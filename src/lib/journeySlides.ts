import type { Media, Station, Todo } from "./types";
import { formatEta } from "./format";

const extra = (m: Media) => ({ title: m.title, description: m.description, when: formatEta(m.taken_date, m.taken_time) });

export type Slide = {
  id: string;
  kind: "image" | "video" | "note";
  url?: string;
  path?: string | null; // where the file is in storage (for downloads)
  caption?: string | null;
  title?: string | null;
  description?: string | null;
  when?: string | null; // formatted date/time it was added
  label?: string; // the to-do this belongs to
};

const noteOrMedia = (m: Media, label?: string): Slide | null =>
  m.kind === "note" ? { id: m.id, kind: "note", caption: m.caption, label, ...extra(m) } : m.url ? { id: m.id, kind: m.kind, url: m.url, path: m.path, caption: m.caption, label, ...extra(m) } : null;

/** Oldest upload first, so memories play in the order they were added. */
const byUpload = (ms: Media[]) => [...ms].sort((a, b) => a.created_at.localeCompare(b.created_at));

/** A station's own slides: the media attached to the station itself (the plan is not played, only listed). */
export function slidesOf(s: Station): Slide[] {
  return byUpload(s.media).flatMap((m) => noteOrMedia(m) ?? []);
}

/** An activity (sub-station)'s slides: the photos, videos and notes added under it. */
export function slidesOfTodo(t: Todo): Slide[] {
  return byUpload(t.media).flatMap((m) => noteOrMedia(m) ?? []);
}
