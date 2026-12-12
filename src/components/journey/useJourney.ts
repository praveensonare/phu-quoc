"use client";
import { useCallback, useState } from "react";

/** Speed options relative to normal ("1×"), which itself runs 1.5× faster than the original pace. */
export const SPEEDS = [
  { label: "−2×", factor: 0.5 },
  { label: "1×", factor: 1 },
  { label: "2×", factor: 2 },
] as const;
const BASE_RATE = 1.5;
import type { Station } from "@/lib/types";
import { clamp, hourOf } from "@/lib/sky";

export type Scene = "map" | "intro" | "station" | "travel" | "thanks";
type State = { scene: Scene; index: number; playing: boolean };

const hrs = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h + m / 60;
};

/** Hour of the day a station is shown at: from its activity times / ETA when set, else spread along the journey. */
function stationHour(s: Station, i: number, last: number) {
  const times = s.todos.flatMap((t) => (t.due_time ? [hrs(t.due_time)] : []));
  const raw = times.length > 1 ? (times[0] + times[times.length - 1]) / 2 : s.eta_time ? hrs(s.eta_time) : times[0];
  return raw != null ? clamp(raw, 5.6, 20.6) : hourOf(last > 0 ? 0.04 + 0.96 * (i / last) : 0.04);
}

export const located = (s?: Station) => !!s && s.lat != null && s.lng != null;

/** The journey's state machine: intro → (station → travel)* → thanks, or the plain map. */
export function useJourney(stations: Station[]) {
  const [s, setS] = useState<State>({ scene: "intro", index: 0, playing: true });
  const [speed, setSpeed] = useState(1); // index into SPEEDS
  const rate = BASE_RATE * SPEEDS[speed].factor;
  const last = stations.length - 1;

  const begin = useCallback((i = 0) => setS({ scene: "station", index: Math.max(0, i), playing: true }), []);
  const stationDone = useCallback(
    () => setS((p) => (p.index >= last ? { ...p, scene: "thanks" } : { ...p, scene: "travel" })),
    [last],
  );
  const travelDone = useCallback(() => setS((p) => ({ scene: "station", index: Math.min(p.index + 1, last), playing: p.playing })), [last]);
  const next = useCallback(() => setS((p) => (p.index >= last ? { ...p, scene: "thanks" } : { ...p, scene: "station", index: p.index + 1 })), [last]);
  const prev = useCallback(
    () => setS((p) => (p.scene === "thanks" ? { ...p, scene: "station", index: last } : { ...p, scene: "station", index: Math.max(0, p.index - 1) })),
    [last],
  );
  const toggle = useCallback(() => setS((p) => ({ ...p, playing: !p.playing })), []);
  const showMap = useCallback(() => setS((p) => ({ ...p, scene: "map" })), []);

  const from = stations[s.index];
  const to = stations[s.index + 1];
  // Sunrise on the intro, night on the thank-you, otherwise the hour of the station being shown (or travelled to).
  const at = (i: number) => (stations[i] ? stationHour(stations[i], i, last) : hourOf(0.04));
  const hour = s.scene === "intro" ? 5.6 : s.scene === "thanks" ? 20.6 : s.scene === "travel" ? at(s.index + 1) : at(s.index);

  return {
    ...s, from, to, hour, last, speed, setSpeed, rate,
    mapTravel: s.scene === "travel" && located(from) && located(to),
    begin, stationDone, travelDone, next, prev, toggle, showMap,
  };
}
