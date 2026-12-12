import type { Station, Todo } from "./types";
import type { Transport } from "./transport";

export type Pt = { id: string; name: string; lat: number | null; lng: number | null };

/** One stop of the journey: a station, or one of its activities (a sub-station). */
export type Step = {
  id: string;
  kind: "station" | "sub";
  stationIndex: number;
  station: Station;
  todo?: Todo;
  pt: Pt;
  mode: Transport; // how you get here from the previous step
};

/** Station, then each of its activities, then the next station… */
export function buildSteps(stations: Station[]): Step[] {
  const out: Step[] = [];
  stations.forEach((s, si) => {
    out.push({ id: s.id, kind: "station", stationIndex: si, station: s, pt: { id: s.id, name: s.name, lat: s.lat, lng: s.lng }, mode: s.transport });
    s.todos.forEach((t) =>
      out.push({ id: t.id, kind: "sub", stationIndex: si, station: s, todo: t, pt: { id: t.id, name: t.text, lat: t.lat, lng: t.lng }, mode: t.transport ?? "walk" }),
    );
  });
  return out;
}

export const hasPt = (p?: Pt | null): p is Pt => !!p && p.lat != null && p.lng != null;

/** Where you stand at step k: its own point, else the closest earlier located one. */
export function anchorAt(steps: Step[], k: number): Pt | null {
  for (let i = k; i >= 0; i--) if (hasPt(steps[i]?.pt)) return steps[i].pt;
  return null;
}
