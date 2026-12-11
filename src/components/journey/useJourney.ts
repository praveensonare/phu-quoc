"use client";
import { useCallback, useState } from "react";
import type { Station } from "@/lib/types";

export type Scene = "map" | "intro" | "station" | "travel" | "thanks";
type State = { scene: Scene; index: number; playing: boolean };

export const located = (s?: Station) => !!s && s.lat != null && s.lng != null;

/** The journey's state machine: intro → (station → travel)* → thanks, or the plain map. */
export function useJourney(stations: Station[]) {
  const [s, setS] = useState<State>({ scene: "intro", index: 0, playing: true });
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
  // 0 = sunrise at the first station … 1 = night at the last.
  const at = (i: number) => (last > 0 ? 0.04 + 0.96 * (i / last) : 0.04);
  const progress =
    s.scene === "intro" ? 0 : s.scene === "thanks" ? 1 : s.scene === "travel" ? at(s.index + 1) : at(s.index);

  return {
    ...s, from, to, progress, last,
    mapTravel: s.scene === "travel" && located(from) && located(to),
    begin, stationDone, travelDone, next, prev, toggle, showMap,
  };
}
