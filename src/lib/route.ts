import type { Transport } from "./transport";

export type LL = [number, number];

// Free routing on OpenStreetMap data (CORS-enabled). Walking, cycling and driving follow real streets.
const PROFILE: Partial<Record<Transport, string>> = { walk: "routed-foot", cycle: "routed-bike", car: "routed-car", buggy: "routed-car" };
export const isRouted = (m: Transport) => m in PROFILE;

const cache = new Map<string, LL[] | null>();

/** Planar length in metres (accurate enough at trip scale). */
export function lengthM(pts: LL[]) {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot((pts[i][0] - pts[i - 1][0]) * 111_320, (pts[i][1] - pts[i - 1][1]) * 111_320 * Math.cos((pts[i][0] * Math.PI) / 180));
  return d;
}

/** The street route from a to b, or null (no route, too slow, or a silly detour) so the caller can draw a straight line. */
export async function routeLeg(a: LL, b: LL, mode: Transport, signal?: AbortSignal): Promise<LL[] | null> {
  const profile = PROFILE[mode];
  if (!profile) return null;
  const key = `${profile}|${a}|${b}`;
  if (cache.has(key)) return cache.get(key)!;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const r = await fetch(`https://routing.openstreetmap.de/${profile}/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`, { signal: ctrl.signal });
    if (!r.ok) return null;
    const coords = (await r.json()).routes?.[0]?.geometry?.coordinates as [number, number][] | undefined;
    if (!coords?.length) return null;
    const path: LL[] = [a, ...coords.map(([lng, lat]) => [lat, lng] as LL), b];
    const out = lengthM(path) > lengthM([a, b]) * 4 + 300 ? null : path;
    cache.set(key, out);
    return out;
  } catch {
    return null; // aborted / offline: not cached, try again next time
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

/** n+1 evenly spaced points along a path (so animation speed is steady however the route is digitised). */
export function resample(pts: LL[], n: number): LL[] {
  if (pts.length < 2) return pts;
  const cos = Math.cos((pts[0][0] * Math.PI) / 180);
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], (p[1] - pts[i][1]) * cos));
  const total = seg.reduce((s, x) => s + x, 0);
  if (!total) return pts;
  const out: LL[] = [];
  let i = 0;
  let acc = 0;
  for (let k = 0; k <= n; k++) {
    const target = (k / n) * total;
    while (i < seg.length - 1 && acc + seg[i] < target) acc += seg[i++];
    const t = seg[i] ? Math.min(1, (target - acc) / seg[i]) : 0;
    out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]);
  }
  return out;
}
