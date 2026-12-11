import type { Media, Station } from "./types";
import { formatEta } from "./format";

const extra = (m: Media) => ({ title: m.title, description: m.description, when: formatEta(m.taken_date, m.taken_time) });

export type Slide = {
  id: string;
  kind: "image" | "video" | "note" | "plan"; // plan = the station's activity timeline
  url?: string;
  caption?: string | null;
  title?: string | null;
  description?: string | null;
  when?: string | null; // formatted date/time it was added
  label?: string; // the to-do this belongs to
};

/** Everything worth showing for a station, in order: its own media, then each to-do's entries. */
export function slidesOf(s: Station): Slide[] {
  const own = s.media.filter((m) => m.url && m.kind !== "note");
  const slides: Slide[] = s.todos.length ? [{ id: `plan-${s.id}`, kind: "plan" }] : [];
  slides.push(...own.map((m) => ({ id: m.id, kind: m.kind as "image" | "video", url: m.url, caption: m.caption, ...extra(m) })));
  for (const t of s.todos) {
    for (const m of t.media) {
      if (m.kind === "note") slides.push({ id: m.id, kind: "note", caption: m.caption, label: t.text, ...extra(m) });
      else if (m.url) slides.push({ id: m.id, kind: m.kind, url: m.url, caption: m.caption, label: t.text, ...extra(m) });
    }
  }
  return slides;
}
