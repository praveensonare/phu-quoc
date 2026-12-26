import type { Coords } from "./geo";

// OpenStreetMap Nominatim (free, no key). Biased to the open trip's area (Phú Quốc until a trip says otherwise).
const PHU_QUOC = { name: "Phu Quoc, Vietnam", box: "103.7,10.6,104.2,9.8" }; // box = left,top,right,bottom
let area = PHU_QUOC;
let areaFor = "";

/** Points searches at a trip's location (e.g. "Singapore"): its name and the map box around it. */
export function setSearchArea(location: string) {
  const loc = location.trim();
  if (!loc || loc === areaFor) return;
  areaFor = loc;
  if (/ph[uú]\s*qu[oố]c/i.test(loc)) return void (area = PHU_QUOC);
  area = { name: loc, box: "" }; // the name works at once; the box follows when found
  fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(loc)}`)
    .then((r) => r.json())
    .then(([hit]) => {
      const b = hit?.boundingbox as string[] | undefined; // [south, north, west, east]
      if (b && areaFor === loc) area = { name: loc, box: `${b[2]},${b[1]},${b[3]},${b[0]}` };
    })
    .catch(() => {});
}

type Hit = Coords & { label: string };

async function search(q: string): Promise<Hit | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const box = area.box ? `&viewbox=${area.box}` : "";
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1${box}&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    const [hit] = await res.json();
    return hit ? { lat: parseFloat(hit.lat), lng: parseFloat(hit.lon), label: String(hit.display_name ?? "").toLowerCase() } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const GENERIC = new Set(["airport", "international", "hotel", "resort", "beach", "restaurant", "station", "phu", "quoc", "vietnam", "the", "and"]);

/**
 * Looks up a place name on the internet. Tries "<name>, <trip area>" (e.g. Phu Quoc, Vietnam) first, but only trusts it when the
 * result actually mentions a distinctive word from the name (so "Singapore Airport" is not mistaken for Phu Quoc's airport);
 * otherwise falls back to the bare name.
 */
export async function geocode(name: string): Promise<Coords | null> {
  const areaWords = new Set(area.name.toLowerCase().split(/[^\p{L}\p{N}]+/u));
  const key = name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4 && !GENERIC.has(w) && !areaWords.has(w));
  const local = await search(`${name}, ${area.name}`);
  if (local && (key.length === 0 || key.some((w) => local.label.includes(w)))) return local;
  return (await search(name)) ?? local;
}

/** The middle of the open trip's area (where a map should start when nothing is picked yet), if known. */
export function searchAreaCenter(): Coords | null {
  const [l, t, r, b] = area.box.split(",").map(Number);
  return area.box && [l, t, r, b].every(Number.isFinite) ? { lat: (t + b) / 2, lng: (l + r) / 2 } : null;
}

/** The open trip's area name, e.g. "Phu Quoc, Vietnam" or "Singapore". */
export const searchAreaName = () => area.name;

export type PlaceHit = { name: string; detail: string; lat: number; lng: number };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function nominatim(q: string, box: string, bounded: boolean, signal?: AbortSignal): Promise<PlaceHit[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=7&accept-language=en${box ? `&viewbox=${box}${bounded ? "&bounded=1" : ""}` : ""}&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const rows = (await res.json()) as { name?: string; display_name: string; lat: string; lon: string }[];
  return rows.map((r) => {
    const parts = r.display_name.split(",").map((p) => p.trim());
    const detail = [...parts.slice(1, 3), parts.length > 3 ? parts[parts.length - 1] : ""].filter(Boolean).join(", ");
    return { name: r.name || parts[0], detail, lat: parseFloat(r.lat), lng: parseFloat(r.lon) };
  });
}

/**
 * Proposes real places that match what the admin typed (OpenStreetMap Nominatim): first ones around `near`
 * (the station, or the trip's area), then — if that finds little — matches anywhere, e.g. "Singapore Airport".
 */
export async function suggestPlaces(q: string, near?: Coords | null, signal?: AbortSignal): Promise<PlaceHit[]> {
  const box = near ? `${near.lng - 0.04},${near.lat + 0.04},${near.lng + 0.04},${near.lat - 0.04}` : area.box;
  const out: PlaceHit[] = box ? await nominatim(q, box, true, signal) : [];
  if (out.length < 3) {
    await sleep(1100); // the free service allows about one request per second
    out.push(...(await nominatim(box ? q : `${q}, ${area.name}`, box, false, signal)));
  }
  const seen = new Set<string>();
  return out
    .filter((h) => {
      const k = `${h.name}|${h.lat.toFixed(3)}|${h.lng.toFixed(3)}`;
      return !seen.has(k) && seen.add(k);
    })
    .slice(0, 6);
}
