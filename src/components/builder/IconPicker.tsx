"use client";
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
  const abort = useRef<AbortController | null>(null);

  async function run(q: string) {
    abort.current?.abort();
    const ctrl = (abort.current = new AbortController());
    setState("busy");
    try {
      const found = await searchImages(q, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setHits(found);
      setState(found.length ? "idle" : "empty");
    } catch {
      if (!ctrl.signal.aborted) setState("error");
    }
  }

  // New station: look for photos automatically once a name is typed.
  useEffect(() => {
    const q = name.trim();
    if (!autoSearch || q.length < 3) return;
    const t = setTimeout(() => run(q), 900);
    return () => clearTimeout(t);
  }, [name, autoSearch]);

  return (
    <div className="mb-3">
      <div className="mb-2 flex gap-2 text-sm">
        <button
          type="button"
          disabled={name.trim().length < 2}
          onClick={() => run(name.trim())}
          className="flex-1 rounded-lg bg-slate-100 py-2.5 hover:bg-slate-200 disabled:opacity-50"
        >
          🔎 Find photos online
        </button>
        <label className="flex-1 cursor-pointer rounded-lg bg-slate-100 py-2.5 text-center hover:bg-slate-200">
          ⬆ Upload own
          <input type="file" accept="image/*" hidden onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = ""; // so the gallery opens fresh next time
              if (f) onPickFile(f);
            }} />
        </label>
      </div>
      {state === "busy" && <p className="text-xs text-slate-500">Searching photos…</p>}
      {state === "empty" && <p className="text-xs text-slate-500">No photos found for that name. Try upload instead.</p>}
      {state === "error" && <p className="text-xs text-red-600">Photo search failed. You can upload your own.</p>}
      {hits.length > 0 && (
        <>
          <p className="mb-1 text-xs text-slate-500">Tap a photo, then crop it for the card icon:</p>
          <div className="grid grid-cols-4 gap-2">
            {hits.map((h) => (
              <button key={h.thumb} type="button" onClick={() => onPickHit(h)} className="aspect-square overflow-hidden rounded-lg ring-1 ring-slate-200 hover:ring-2 hover:ring-teal-500">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={h.thumb} alt={h.title} loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
