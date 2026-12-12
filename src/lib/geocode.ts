import type { Coords } from "./geo";

// OpenStreetMap Nominatim (free, no key). Biased to the Phu Quoc area.
const VIEWBOX = "103.7,10.6,104.2,9.8"; // left,top,right,bottom

type Hit = Coords & { label: string };

async function search(q: string): Promise<Hit | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&viewbox=${VIEWBOX}&q=${encodeURIComponent(q)}`;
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
 * Looks up a place name on the internet. Tries "<name>, Phu Quoc, Vietnam" first, but only trusts it when the
 * result actually mentions a distinctive word from the name (so "Singapore Airport" is not mistaken for Phu Quoc's airport);
 * otherwise falls back to the bare name.
 */
export async function geocode(name: string): Promise<Coords | null> {
  const key = name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4 && !GENERIC.has(w));
  const local = await search(`${name}, Phu Quoc, Vietnam`);
  if (local && (key.length === 0 || key.some((w) => local.label.includes(w)))) return local;
  return (await search(name)) ?? local;
}

export type PlaceHit = { name: string; detail: string; lat: number; lng: number };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function nominatim(q: string, box: string, bounded: boolean, signal?: AbortSignal): Promise<PlaceHit[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=7&accept-language=en&viewbox=${box}${bounded ? "&bounded=1" : ""}&q=${encodeURIComponent(q)}`;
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
 * (the station, or Phú Quốc), then — if that finds little — matches anywhere, e.g. "Singapore Airport".
 */
export async function suggestPlaces(q: string, near?: Coords | null, signal?: AbortSignal): Promise<PlaceHit[]> {
  const box = near ? `${near.lng - 0.04},${near.lat + 0.04},${near.lng + 0.04},${near.lat - 0.04}` : VIEWBOX;
  const out: PlaceHit[] = await nominatim(q, box, true, signal);
  if (out.length < 3) {
    await sleep(1100); // the free service allows about one request per second
    out.push(...(await nominatim(q, box, false, signal)));
  }
  const seen = new Set<string>();
  return out
    .filter((h) => {
      const k = `${h.name}|${h.lat.toFixed(3)}|${h.lng.toFixed(3)}`;
      return !seen.has(k) && seen.add(k);
    })
    .slice(0, 6);
}
