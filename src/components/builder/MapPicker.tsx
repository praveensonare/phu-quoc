"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { Coords } from "@/lib/geo";
import { geocode } from "@/lib/geocode";

const PIN = L.divIcon({
  className: "",
  html: `<div style="font-size:34px;line-height:1;transform:translate(-50%,-100%);filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))">📍</div>`,
  iconSize: [0, 0],
});

/** A map to choose a spot: tap anywhere or drag the pin. Search jumps the map to a place. */
export default function MapPicker({ start, center, onPick, onClose }: { start: Coords | null; center: Coords | null; onPick: (c: Coords) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const [at, setAt] = useState<Coords | null>(start);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!box.current || map.current) return;
    const first = start ?? center ?? { lat: 10.2, lng: 103.97 };
    const m = L.map(box.current, { zoomControl: true }).setView([first.lat, first.lng], start ? 16 : 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
    const place = (c: Coords) => {
      setAt(c);
      if (pin.current) pin.current.setLatLng([c.lat, c.lng]);
      else {
        pin.current = L.marker([c.lat, c.lng], { icon: PIN, draggable: true }).addTo(m);
        pin.current.on("dragend", () => {
          const p = pin.current!.getLatLng();
          setAt({ lat: p.lat, lng: p.lng });
        });
      }
    };
    if (start) place(start);
    m.on("click", (e: L.LeafletMouseEvent) => place({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    (m as L.Map & { place?: (c: Coords) => void }).place = place;
    setTimeout(() => m.invalidateSize(), 80); // the dialog has just opened
    return () => {
      m.remove();
      map.current = null;
      pin.current = null;
    };
    // Built once when the picker opens; later changes to where it started don't move it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function find(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim() || !map.current) return;
    setMsg("Searching…");
    const c = await geocode(q.trim());
    if (!c) return setMsg("Nothing found — try another name, or move the map yourself.");
    setMsg("");
    map.current.setView([c.lat, c.lng], 16);
    (map.current as L.Map & { place?: (c: Coords) => void }).place?.(c);
  }

  return (
    <div>
      <form onSubmit={find} className="mb-2 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a place to jump there" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-base sm:text-sm" />
        <button className="rounded-lg bg-slate-100 px-3 py-2 text-sm hover:bg-slate-200">🔎</button>
      </form>
      {msg && <p className="mb-1 text-xs text-slate-500">{msg}</p>}
      <div ref={box} className="h-[55dvh] w-full overflow-hidden rounded-lg ring-1 ring-slate-200" />
      <p className="mt-2 text-center text-sm text-slate-600">
        {at ? `📍 ${at.lat.toFixed(5)}, ${at.lng.toFixed(5)} — drag the pin or tap elsewhere to adjust` : "Tap the map where it is"}
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={onClose} className="flex-1 rounded-lg bg-slate-100 py-2.5 text-sm">Cancel</button>
        <button type="button" disabled={!at} onClick={() => at && onPick(at)} className="flex-1 rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white disabled:opacity-40">Use this spot</button>
      </div>
    </div>
  );
}
