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
