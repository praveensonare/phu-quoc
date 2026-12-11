import type { Media, Station } from "./types";

/** Every viewable photo/video on a station, including those added under its to-dos. */
export const allMedia = (s: Station): Media[] =>
  [...s.media, ...s.todos.flatMap((t) => t.media)].filter((m) => m.url && m.kind !== "note");
