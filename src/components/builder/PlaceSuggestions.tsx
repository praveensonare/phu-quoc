"use client";
import { useEffect, useRef, useState } from "react";
import type { Coords } from "@/lib/geo";
import { suggestPlaces, type PlaceHit } from "@/lib/geocode";

/** "Did you mean…?" — proposes real places for what the admin typed; picking one fills the exact name and location. */
export default function PlaceSuggestions({
  query, near, active = true, onPick,
}: {
  query: string;
  near?: Coords | null; // prefer places around here (the station)
  active?: boolean;
  onPick: (hit: PlaceHit) => void;
}) {
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [state, setState] = useState<"idle" | "busy" | "empty" | "error">("idle");
  const abort = useRef<AbortController | null>(null);
  const [picked, setPicked] = useState(""); // don't re-suggest right after choosing

  async function run(q: string) {
    abort.current?.abort();
    const ctrl = (abort.current = new AbortController());
    setState("busy");
    try {
      const found = await suggestPlaces(q, near, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setHits(found);
      setState(found.length ? "idle" : "empty");
    } catch {
      if (!ctrl.signal.aborted) setState("error");
    }
  }

  // Search once the admin pauses typing (a pause, not every keystroke, keeps the free service happy).
  useEffect(() => {
    const q = query.trim();
    if (!active || q.length < 3 || q === picked) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHits([]);
      setState("idle");
      return;
    }
    const t = setTimeout(() => run(q), 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, active, picked]);

  if (!active || query.trim().length < 3 || query.trim() === picked) return null;

  return (
    <div className="-mt-2 mb-3 rounded-xl bg-teal-50/70 p-2 text-sm">
      <div className="flex items-center justify-between gap-2 px-1 pb-1 text-xs text-slate-500">
        <span>
          {state === "busy" && "Searching places…"}
          {state === "empty" && "No matching places found."}
          {state === "error" && "Place search failed."}
          {state === "idle" && hits.length > 0 && "Did you mean… (tap to use the exact name and location)"}
          {state === "idle" && hits.length === 0 && "Pause typing to get suggestions."}
        </span>
        <button type="button" onClick={() => run(query.trim())} className="shrink-0 rounded-md bg-white px-2 py-1 font-medium text-teal-700 shadow-sm">🔎 Suggest</button>
      </div>
      {hits.length > 0 && (
        <ul className="space-y-1">
          {hits.map((h) => (
            <li key={`${h.name}${h.lat}${h.lng}`}>
              <button
                type="button"
                onClick={() => {
                  setPicked(h.name.trim());
                  setHits([]);
                  onPick(h);
                }}
                className="w-full rounded-lg bg-white px-3 py-2 text-left shadow-sm hover:bg-teal-50"
              >
                <span className="block font-medium text-slate-800">📍 {h.name}</span>
                {h.detail && <span className="block truncate text-xs text-slate-500">{h.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
