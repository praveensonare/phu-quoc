"use client";
import { useCallback, useMemo, useState } from "react";
import type { Station } from "@/lib/types";
import { clamp, hourOf } from "@/lib/sky";
import { buildSteps, hasPt, resolvePoints, type Step } from "@/lib/journeySteps";

/** Speed options relative to normal ("1×"), which itself runs 1.5× faster than the original pace. */
export const SPEEDS = [
  { label: "−2×", factor: 0.5 },
  { label: "1×", factor: 1 },
  { label: "2×", factor: 2 },
] as const;
const BASE_RATE = 1.5;

export type Scene = "map" | "intro" | "station" | "travel" | "thanks";
type State = { scene: Scene; index: number; playing: boolean }; // index = position in the flattened steps

const hrs = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h + m / 60;
};

/** Hour of the day a step is shown at: from its times / ETA when set, else spread along the journey. */
function stepHour(st: Step, stationCount: number) {
  const s: Station = st.station;
  const times = s.todos.flatMap((t) => (t.due_time ? [hrs(t.due_time)] : []));
  const own = st.todo?.due_time ? hrs(st.todo.due_time) : undefined;
  const raw = own ?? (times.length > 1 ? (times[0] + times[times.length - 1]) / 2 : s.eta_time ? hrs(s.eta_time) : times[0]);
  return raw != null ? clamp(raw, 5.6, 20.6) : hourOf(stationCount > 1 ? 0.04 + 0.96 * (st.stationIndex / (stationCount - 1)) : 0.04);
}

/**
 * The journey's state machine over a flat list of steps (station → its activities → next station …):
 * intro → (step → travel)* → thanks, or the plain map.
 */
export function useJourney(stations: Station[]) {
  const steps = useMemo(() => buildSteps(stations), [stations]);
  const pts = useMemo(() => resolvePoints(steps), [steps]); // a map position for every step
  // Every leg of the journey (from step i to step i+1), for the closing recap map.
  const legs = useMemo(
    () => steps.slice(1).flatMap((st, i) => (hasPt(pts[i]) && hasPt(pts[i + 1]) ? [{ key: i, from: pts[i], to: pts[i + 1], mode: st.mode }] : [])),
    [steps, pts],
  );
  const [visit, setVisit] = useState(0); // bumped on each arrival, so a stop's photos and videos always start over
  const [s, setS] = useState<State>({ scene: "intro", index: 0, playing: true });
  const [speed, setSpeed] = useState(1); // index into SPEEDS
  const rate = BASE_RATE * SPEEDS[speed].factor;
  const last = steps.length - 1;

  /** Start at a station, or at one of its activities. */
  const begin = useCallback(
    (stationIndex = 0, todoId?: string) => {
      const k = steps.findIndex((st) => st.stationIndex === stationIndex && (todoId ? st.todo?.id === todoId : st.kind === "station"));
      setVisit((v) => v + 1);
      setS({ scene: "station", index: Math.max(0, k), playing: true });
    },
    [steps],
  );
  const stepDone = useCallback(() => setS((p) => (p.index >= last ? { ...p, scene: "thanks" } : { ...p, scene: "travel" })), [last]);
  const travelDone = useCallback(() => {
    setVisit((v) => v + 1);
    setS((p) => ({ scene: "station", index: Math.min(p.index + 1, last), playing: p.playing }));
  }, [last]);
  const next = useCallback(() => {
    setVisit((v) => v + 1);
    setS((p) => (p.index >= last ? { ...p, scene: "thanks" } : { ...p, scene: "station", index: p.index + 1 }));
  }, [last]);
  const prev = useCallback(() => {
    setVisit((v) => v + 1);
    setS((p) => (p.scene === "thanks" ? { ...p, scene: "station", index: last } : { ...p, scene: "station", index: Math.max(0, p.index - 1) }));
  }, [last]);
  const toggle = useCallback(() => setS((p) => ({ ...p, playing: !p.playing })), []);
  const showMap = useCallback(() => setS((p) => ({ ...p, scene: "map" })), []);

  const step: Step | undefined = steps[s.index];
  const nextStep: Step | undefined = steps[s.index + 1];
  const inTravel = s.scene === "travel";
  const shown = inTravel ? nextStep : step; // the step the display is "about"

  // Sunrise on the intro, night on the thank-you, otherwise the hour of the step being shown (or travelled to).
  const hour = s.scene === "intro" ? 5.6 : s.scene === "thanks" ? 20.6 : shown ? stepHour(shown, stations.length) : hourOf(0.04);

  // The leg being travelled: from where you stand to the next step, by that step's transport.
  const legFrom = inTravel ? (pts[s.index] ?? null) : null;
  const legTo = inTravel && nextStep ? (pts[s.index + 1] ?? null) : null;
  const mapLeg = inTravel && hasPt(legFrom) && hasPt(legTo) && (legFrom.lat !== legTo.lat || legFrom.lng !== legTo.lng);

  return {
    ...s, steps, step, nextStep, hour, last, speed, setSpeed, rate,
    stationIndex: shown?.stationIndex ?? 0, // which station's dot is lit
    visit, legs,
    focus: pts[s.index] ?? null, // where the mini map looks
    legFrom, legTo, legMode: nextStep?.mode, legKey: `${s.index}`,
    mapTravel: mapLeg,
    begin, stepDone, travelDone, next, prev, toggle, showMap,
  };
}
