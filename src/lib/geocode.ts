import type { Coords } from "./geo";

// OpenStreetMap Nominatim (free, no key). Biased to the Phu Quoc area.
const VIEWBOX = "103.7,10.6,104.2,9.8"; // left,top,right,bottom

async function search(q: string): Promise<Coords | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&viewbox=${VIEWBOX}&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    const [hit] = await res.json();
    return hit ? { lat: parseFloat(hit.lat), lng: parseFloat(hit.lon) } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** Looks up a place name on the internet. Tries "<name>, Phu Quoc" first, then the bare name. */
export async function geocode(name: string): Promise<Coords | null> {
  return (await search(`${name}, Phu Quoc, Vietnam`)) ?? (await search(name));
}
