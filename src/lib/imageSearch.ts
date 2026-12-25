import { searchAreaName } from "./geocode";
export type ImageHit = {
  thumb: string; // ~900px wide, CORS-enabled
  title: string;
  author: string;
  license: string;
  source: string; // Commons page
};

const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

type Page = { hits: ImageHit[]; next: number | null };

/** One page of Wikimedia Commons results; `next` is the offset of the following page (null at the end). */
async function commons(q: string, offset: number, signal?: AbortSignal): Promise<Page> {
  const params = new URLSearchParams({
    action: "query", generator: "search", gsrsearch: q, gsrnamespace: "6", gsrlimit: "12", gsroffset: String(offset),
    prop: "imageinfo", iiprop: "url|mime|extmetadata", iiurlwidth: "900", format: "json", origin: "*",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, { signal });
  if (!res.ok) return { hits: [], next: null };
  const json = await res.json();
  const pages = Object.values(json.query?.pages ?? {}) as {
    index: number; title: string;
    imageinfo?: { thumburl: string; mime: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[];
  }[];
  const hits = pages
    .sort((a, b) => a.index - b.index)
    .flatMap((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii || !/^image\/(jpeg|png)$/.test(ii.mime)) return [];
      return [{
        thumb: ii.thumburl,
        title: p.title.replace(/^File:/, "").replace(/\.[a-z]+$/i, ""),
        author: strip(ii.extmetadata?.Artist?.value ?? "Unknown"),
        license: ii.extmetadata?.LicenseShortName?.value ?? "",
        source: ii.descriptionurl,
      }];
    });
  const next = json.continue?.gsroffset;
  return { hits, next: typeof next === "number" ? next : null };
}

export type ImageSearch = { hits: ImageHit[]; next: number | null; query: string };

/**
 * Finds freely-licensed photos (Wikimedia Commons). With `nearPhuQuoc`, the trip's area (e.g. "Phu Quoc") is added to the search first
 * (falling back to the plain words when that finds too little). Pass `offset` (and the returned `query`) for more.
 */
export async function searchImages(
  words: string,
  { nearPhuQuoc = true, offset = 0, query, signal }: { nearPhuQuoc?: boolean; offset?: number; query?: string; signal?: AbortSignal } = {},
): Promise<ImageSearch> {
  if (query) {
    const p = await commons(query, offset, signal); // "show more": continue the same search
    return { ...p, query };
  }
  const w = words.trim();
  const place = searchAreaName().split(",")[0].trim(); // "Phu Quoc", "Singapore", …
  if (nearPhuQuoc && place && !w.toLowerCase().includes(place.toLowerCase()) && !/qu[oố]c/i.test(w)) {
    const first = await commons(`${w} ${place}`, 0, signal);
    if (first.hits.length >= 4) return { ...first, query: `${w} ${place}` };
  }
  const plain = await commons(w, 0, signal);
  return { ...plain, query: w };
}
