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

const MODE_METRES: Record<string, number> = { walk: 90, cycle: 160, buggy: 220, water_taxi: 300, cable_car: 300, car: 400, bus: 400, train: 500, plane: 800 };

/**
 * A map position for every step, so every movement can be shown on the map. A step with its own
 * location uses it; one with none (or at exactly the same spot as the step before) is placed a short
 * hop from where you were, in a steady drifting direction, so the vehicle still travels on the map.
 */
export function resolvePoints(steps: Step[]): Pt[] {
  const seed = steps.find((s) => hasPt(s.pt))?.pt;
  const out: Pt[] = [];
  steps.forEach((s, i) => {
    const prev = out[i - 1];
    if (hasPt(s.pt) && !(hasPt(prev) && prev.lat === s.pt.lat && prev.lng === s.pt.lng)) return void out.push(s.pt);
    if (!hasPt(prev)) return void out.push(seed ? { ...s.pt, lat: seed.lat, lng: seed.lng } : s.pt);
    const pl = prev.lat as number;
    const pg = prev.lng as number;
    const bearing = ((i * 67 + 25) % 360) * (Math.PI / 180);
    const m = MODE_METRES[s.mode] ?? 150;
    const dLat = (Math.cos(bearing) * m) / 111_320;
    const dLng = (Math.sin(bearing) * m) / (111_320 * Math.cos((pl * Math.PI) / 180));
    out.push({ ...s.pt, lat: pl + dLat, lng: pg + dLng });
  });
  return out;
}

/** Where you stand at step k: its own point, else the closest earlier located one. */
export function anchorAt(steps: Step[], k: number): Pt | null {
  for (let i = k; i >= 0; i--) if (hasPt(steps[i]?.pt)) return steps[i].pt;
  return null;
}

const TRIP_TZ = "Asia/Ho_Chi_Minh";

/** The current moment at the trip, as "YYYY-MM-DD HH:MM" (comparable with the stored local dates/times). */
export function tripNowKey(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TRIP_TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

const key = (date: string | null, time: string | null) => (date ? `${date} ${(time ?? "00:00").slice(0, 5)}` : null);

/** Has this step already happened by `now`? It has photos/notes or an actual time, or its planned date/time has come. */
function reached(st: Step, now: string) {
  if (st.station.kind === "start") return true;
  if (st.todo) {
    if (st.todo.media.length || st.todo.actual_date) return true;
    const k = key(st.todo.due_date ?? st.station.eta_date, st.todo.due_time);
    return k != null && k <= now;
  }
  if (st.station.media.length || st.station.actual_date) return true;
  const k = key(st.station.eta_date, st.station.eta_time);
  return k != null && k <= now;
}

/** The journey so far: every step up to the last one that has happened by `now` (future plans are not played). */
export function stepsUntil(steps: Step[], now: string): Step[] {
  let last = 0;
  steps.forEach((st, i) => reached(st, now) && (last = i));
  return steps.slice(0, last + 1);
}
