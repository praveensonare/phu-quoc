"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Modal from "../Modal";
import { getPosition, type Coords } from "@/lib/geo";
import { searchAreaCenter } from "@/lib/geocode";

const MapPicker = dynamic(() => import("./MapPicker"), { ssr: false, loading: () => <p className="py-10 text-center text-sm text-slate-500">Loading map…</p> });

export type LocSource = "device" | "manual" | "map" | "search" | "saved";

/** Reads "1.2644, 103.8222" (or with spaces / a semicolon, as copied from Google Maps) into a position. */
export function parseLatLng(lat: string, lng?: string): Coords | null {
  const parts = lng === undefined ? lat.split(/[,;\s]+/).filter(Boolean) : [lat, lng];
  if (parts.length !== 2) return null;
  const [a, b] = parts.map((x) => Number(x.trim()));
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: a, lng: b } : null;
}

/**
 * Where a stop or activity is, set any of three ways: the phone's GPS, typing (or pasting) latitude and
 * longitude, or picking on a map. An optional fourth looks the name up on the internet.
 */
export default function LocationPicker({
  value, source, onChange, onFind, findLabel = "Find from name", autoGps = false, near, emptyText = "No location yet", compact = false,
}: {
  value: Coords | null;
  source?: LocSource | null;
  onChange: (c: Coords | null, source: LocSource | null) => void;
  onFind?: () => Promise<boolean>; // looks the name up; false = nothing found
  findLabel?: string;
  autoGps?: boolean; // try the GPS once when opened (a new stop on the go)
  near?: Coords | null; // where the map starts when nothing is picked yet (e.g. the stop, for an activity)
  emptyText?: string;
  compact?: boolean;
}) {
  const [status, setStatus] = useState<{ busy?: string; error?: string }>({});
  const [typing, setTyping] = useState(false);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [mapOpen, setMapOpen] = useState(false);

  async function gps() {
    setStatus({ busy: "📡 Getting your location…" });
    try {
      onChange(await getPosition(), "device");
      setStatus({});
    } catch (e) {
      setStatus({ error: (e as Error).message });
    }
  }
  async function find() {
    if (!onFind) return;
    setStatus({ busy: "🔎 Looking it up…" });
    setStatus((await onFind()) ? {} : { error: "Nothing found for that name — try the map instead." });
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (autoGps && !value) gps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openTyping() {
    setLat(value ? String(+value.lat.toFixed(6)) : "");
    setLng(value ? String(+value.lng.toFixed(6)) : "");
    setTyping(true);
  }
  // Pasting "lat, lng" into the latitude box fills both.
  const typed = parseLatLng(lat, lng);
  function onLatInput(v: string) {
    const both = parseLatLng(v);
    if (both && /[,;\s]/.test(v.trim())) {
      setLat(String(both.lat));
      setLng(String(both.lng));
    } else setLat(v);
  }

  const icon = { device: "📍", manual: "✏️", map: "🗺", search: "🔎", saved: "📍" }[source ?? "saved"];
  const btn = `rounded-lg bg-slate-200 px-2.5 py-1.5 hover:bg-slate-300 ${compact ? "text-xs" : "text-sm"}`;

  return (
    <div className={`${compact ? "" : "mb-3 "}rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200`}>
      <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${compact ? "text-xs" : "text-sm"} text-slate-600`}>
        {status.busy ?? (status.error ? <span className="text-amber-700">⚠️ {status.error}</span> : value ? `${icon} ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : <span className="text-slate-400">{emptyText}</span>)}
        {value && !status.busy && (
          <button type="button" aria-label="Clear location" onClick={() => onChange(null, null)} className="text-red-500">✕</button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button" onClick={gps} className={btn}>📍 GPS</button>
        <button type="button" onClick={() => (typing ? setTyping(false) : openTyping())} className={btn}>✏️ Lat / Long</button>
        <button type="button" onClick={() => setMapOpen(true)} className={btn}>🗺 Pick on map</button>
        {onFind && <button type="button" onClick={find} className={btn}>🔎 {findLabel}</button>}
      </div>
      {typing && (
        <div className="mt-2 rounded-lg bg-white p-2 ring-1 ring-slate-200">
          <div className="grid grid-cols-2 gap-2">
            <input aria-label="Latitude" inputMode="decimal" value={lat} onChange={(e) => onLatInput(e.target.value)} placeholder="Latitude, e.g. 1.2644" className="min-w-0 rounded-lg border border-slate-300 px-2 py-2 text-base sm:text-sm" />
            <input aria-label="Longitude" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude, e.g. 103.8222" className="min-w-0 rounded-lg border border-slate-300 px-2 py-2 text-base sm:text-sm" />
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Tip: paste “1.2644, 103.8222” (as copied from Google Maps) into the first box.</p>
          {(lat || lng) && !typed && <p className="mt-1 text-xs text-amber-700">Latitude must be between −90 and 90, longitude between −180 and 180.</p>}
          <button
            type="button"
            disabled={!typed}
            onClick={() => {
              onChange(typed, "manual");
              setStatus({});
              setTyping(false);
            }}
            className="mt-2 w-full rounded-lg bg-teal-600 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            Use these coordinates
          </button>
        </div>
      )}
      {mapOpen && (
        <Modal title="Pick the location" size="lg" onClose={() => setMapOpen(false)}>
          <MapPicker
            start={value}
            center={near ?? searchAreaCenter()}
            onClose={() => setMapOpen(false)}
            onPick={(c) => {
              onChange(c, "map");
              setStatus({});
              setMapOpen(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
