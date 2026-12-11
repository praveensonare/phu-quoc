export type ImageHit = {
  thumb: string; // ~900px wide, CORS-enabled
  title: string;
  author: string;
  license: string;
  source: string; // Commons page
};

const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

async function commons(q: string, signal?: AbortSignal): Promise<ImageHit[]> {
  const params = new URLSearchParams({
    action: "query", generator: "search", gsrsearch: q, gsrnamespace: "6", gsrlimit: "15",
    prop: "imageinfo", iiprop: "url|mime|extmetadata", iiurlwidth: "900", format: "json", origin: "*",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, { signal });
  if (!res.ok) return [];
  const json = await res.json();
  const pages = Object.values(json.query?.pages ?? {}) as {
    index: number; title: string;
    imageinfo?: { thumburl: string; mime: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[];
  }[];
  return pages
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
}

/** Finds freely-licensed photos (Wikimedia Commons) for a place name. */
export async function searchImages(name: string, signal?: AbortSignal): Promise<ImageHit[]> {
  const first = await commons(`${name} Phu Quoc`, signal);
  const more = first.length < 4 ? await commons(name, signal) : [];
  const seen = new Set<string>();
  return [...first, ...more].filter((h) => !seen.has(h.title) && seen.add(h.title)).slice(0, 8);
}
