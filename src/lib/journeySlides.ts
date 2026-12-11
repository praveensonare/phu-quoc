import type { Station } from "./types";

export type Slide = {
  id: string;
  kind: "image" | "video" | "note";
  url?: string;
  caption?: string | null;
  label?: string; // the to-do this belongs to
};

/** Everything worth showing for a station, in order: its own media, then each to-do's entries. */
export function slidesOf(s: Station): Slide[] {
  const own = s.media.filter((m) => m.url && m.kind !== "note");
  const slides: Slide[] = own.map((m) => ({ id: m.id, kind: m.kind as "image" | "video", url: m.url, caption: m.caption }));
  for (const t of s.todos) {
    for (const m of t.media) {
      if (m.kind === "note") slides.push({ id: m.id, kind: "note", caption: m.caption, label: t.text });
      else if (m.url) slides.push({ id: m.id, kind: m.kind, url: m.url, caption: m.caption, label: t.text });
    }
  }
  return slides;
}
