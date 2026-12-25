"use client";
import { searchAreaName } from "@/lib/geocode";
import { useEffect, useRef, useState } from "react";
import { searchImages, type ImageHit } from "@/lib/imageSearch";

/** Suggests web photos for the station name, or lets the admin upload their own. */
export default function IconPicker({
  name,
  autoSearch,
  onPickHit,
  onPickFile,
}: {
  name: string;
  autoSearch: boolean;
  onPickHit: (hit: ImageHit) => void;
  onPickFile: (file: File) => void;
}) {
  const [hits, setHits] = useState<ImageHit[]>([]);
  const [state, setState] = useState<"idle" | "busy" | "empty" | "error">("idle");
  const [text, setText] = useState(""); // what to search for; follows the station name until the admin edits it
  const [edited, setEdited] = useState(false);
  const [near, setNear] = useState(true); // add the trip's area (e.g. "Phu Quoc") to the search
  const [used, setUsed] = useState<{ query: string; next: number | null } | null>(null);
  const abort = useRef<AbortController | null>(null);

  async function run(q: string, more = false) {
    abort.current?.abort();
    const ctrl = (abort.current = new AbortController());
    setState("busy");
    try {
      const r = await searchImages(q, {
        nearPhuQuoc: near, signal: ctrl.signal,
        ...(more && used?.next != null ? { offset: used.next, query: used.query } : {}),
      });
      if (ctrl.signal.aborted) return;
      setUsed({ query: r.query, next: r.next });
      setHits((prev) => {
        const base = more ? prev : [];
        const seen = new Set(base.map((h) => h.thumb));
        return [...base, ...r.hits.filter((h) => !seen.has(h.thumb))];
      });
      setState(r.hits.length || more ? "idle" : "empty");
    } catch {
      if (!ctrl.signal.aborted) setState("error");
    }
  }

  // The search box follows the station name until the admin types their own words.
  useEffect(() => {
    if (!edited) setText(name); // eslint-disable-line react-hooks/set-state-in-effect
  }, [name, edited]);

  // New station: look for photos automatically once a name is typed.
  useEffect(() => {
    const q = name.trim();
    if (!autoSearch || edited || q.length < 3) return;
    const t = setTimeout(() => run(q), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, autoSearch, edited]);

  return (
    <div className="mb-3">
      <div className="mb-2 flex gap-2">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setEdited(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (text.trim().length > 1) run(text.trim());
            }
          }}
          placeholder="Search photos, e.g. Grand World canal"
          aria-label="Search photos"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm"
        />
        <button
          type="button"
          disabled={text.trim().length < 2}
          onClick={() => run(text.trim())}
          className="shrink-0 rounded-lg bg-slate-100 px-3 py-2.5 text-sm hover:bg-slate-200 disabled:opacity-50"
        >
          🔎 Search
        </button>
      </div>
      <div className="mb-2 flex items-center justify-between gap-2 text-sm">
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          <input type="checkbox" checked={near} onChange={(e) => setNear(e.target.checked)} /> Near {searchAreaName().split(",")[0]}
        </label>
        <label className="cursor-pointer rounded-lg bg-slate-100 px-3 py-2 text-center hover:bg-slate-200">
          ⬆ Upload own
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = ""; // so the gallery opens fresh next time
              if (f) onPickFile(f);
            }}
          />
        </label>
      </div>
      {state === "busy" && <p className="text-xs text-slate-500">Searching photos…</p>}
      {state === "empty" && <p className="text-xs text-slate-500">No photos found. Try different words above, or upload your own.</p>}
      {state === "error" && <p className="text-xs text-red-600">Photo search failed. You can upload your own.</p>}
      {hits.length > 0 && (
        <>
          <p className="mb-1 text-xs text-slate-500">Tap a photo, then crop it for the card icon. Not right? Change the words above or show more:</p>
          <div className="grid grid-cols-4 gap-2">
            {hits.map((h) => (
              <button key={h.thumb} type="button" onClick={() => onPickHit(h)} className="aspect-square overflow-hidden rounded-lg ring-1 ring-slate-200 hover:ring-2 hover:ring-teal-500">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={h.thumb} alt={h.title} loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          {used?.next != null ? (
            <button
              type="button"
              disabled={state === "busy"}
              onClick={() => run(text.trim(), true)}
              className="mt-2 w-full rounded-lg bg-slate-100 py-2.5 text-sm hover:bg-slate-200 disabled:opacity-60"
            >
              ➕ Show more photos
            </button>
          ) : (
            <p className="mt-2 text-center text-xs text-slate-400">That&apos;s all for this search — try different words.</p>
          )}
        </>
      )}
    </div>
  );
}
