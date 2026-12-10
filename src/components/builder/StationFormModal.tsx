"use client";
import { useEffect, useState } from "react";
import Modal from "../Modal";
import { getSupabase } from "@/lib/supabase";
import { getPosition, type Coords } from "@/lib/geo";
import { geocode } from "@/lib/geocode";
import { uploadMedia, deleteMedia } from "@/lib/media";
import type { Station } from "@/lib/types";

type Props = {
  tripId: string;
  station?: Station; // edit
  position?: number; // add (new station order value)
  onClose: () => void;
  onSaved: () => void;
};

export default function StationFormModal({ tripId, station, position, onClose, onSaved }: Props) {
  const [name, setName] = useState(station?.name ?? "");
  const [description, setDescription] = useState(station?.description ?? "");
  const [coords, setCoords] = useState<Coords | null>(
    station?.lat != null && station?.lng != null ? { lat: station.lat, lng: station.lng } : null,
  );
  const [source, setSource] = useState<"device" | "search" | "saved" | null>(station?.lat != null ? "saved" : null);
  const [geo, setGeo] = useState<"idle" | "busy" | "error">("idle");
  const [geoMsg, setGeoMsg] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function capture() {
    setGeo("busy");
    try {
      setCoords(await getPosition());
      setSource("device");
      setGeo("idle");
    } catch (e) {
      setGeo("error");
      setGeoMsg((e as Error).message);
    }
  }

  async function findFromTitle() {
    if (!name.trim()) return;
    setGeo("busy");
    const g = await geocode(name.trim());
    if (g) {
      setCoords(g);
      setSource("search");
      setGeo("idle");
    } else {
      setGeo("error");
      setGeoMsg("No location found for that title.");
    }
  }

  // Capture the device location automatically in the background.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!coords) capture();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase()!;
    setError("");
    try {
      // No device/saved location -> look the title up on the internet.
      let loc = coords;
      if (!loc || source === "search") {
        setBusy("Finding location…");
        loc = (await geocode(name.trim())) ?? loc;
      }
      setBusy("Saving…");
      const fields = { name: name.trim(), description: description.trim() || null, lat: loc?.lat ?? null, lng: loc?.lng ?? null };
      let id = station?.id;
      if (station) {
        const { error } = await sb.from("stations").update(fields).eq("id", station.id);
        if (error) throw error;
      } else {
        const { data, error } = await sb
          .from("stations")
          .insert({ trip_id: tripId, kind: "station", position, ...fields })
          .select("id")
          .single();
        if (error) throw error;
        id = data.id;
      }
      await deleteMedia(sb, (station?.media ?? []).filter((m) => removed.includes(m.id)));
      for (let i = 0; i < files.length; i++) {
        setBusy(`Uploading ${i + 1}/${files.length}…`);
        await uploadMedia(sb, tripId, id!, files[i]);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy("");
    }
  }

  const input = "mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm";
  const label = "mb-1 block text-xs font-medium text-slate-500";
  const kept = (station?.media ?? []).filter((m) => !removed.includes(m.id));

  return (
    <Modal title={station ? `Edit ${station.name}` : "Add station"} onClose={onClose}>
      <form onSubmit={save}>
        <label className={label}>Station name</label>
        <input required value={name} onChange={(e) => setName(e.target.value)} className={input} placeholder="e.g. Sao Beach" />

        <label className={label}>Description (optional)</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={input} />

        <label className={label}>Location</label>
        <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-base sm:text-sm">
          <span className="text-slate-600">
            {geo === "busy" && "📡 Getting your location…"}
            {geo === "error" && `⚠️ ${geoMsg}`}
            {geo === "idle" && coords && `${source === "search" ? "🔎" : "📍"} ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}${source === "search" ? " (from title)" : ""}`}
            {geo === "idle" && !coords && "No location yet — will be looked up from the title on save"}
          </span>
          <span className="flex shrink-0 gap-3">
            <button type="button" onClick={capture} className="text-teal-700 hover:underline">
              {coords ? "Use my location" : "Retry"}
            </button>
            <button type="button" onClick={findFromTitle} disabled={!name.trim()} className="text-teal-700 hover:underline disabled:opacity-40">
              Find from title
            </button>
          </span>
        </div>

        <label className={label}>Photos & videos (max 50 MB each)</label>
        {kept.length > 0 && (
          <ul className="mb-2 space-y-1 text-sm">
            {kept.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded bg-slate-50 px-2 py-1">
                <span>{m.kind === "image" ? "🖼️" : "🎬"} {m.path.split("/").pop()}</span>
                <button type="button" onClick={() => setRemoved([...removed, m.id])} className="text-red-600">Remove</button>
              </li>
            ))}
          </ul>
        )}
        <input
          type="file"
          multiple
          accept="image/*,video/*"
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          className="mb-1 w-full text-sm"
        />
        {files.length > 0 && <p className="mb-3 text-xs text-slate-500">{files.length} new file(s) will be uploaded</p>}

        <button disabled={!!busy} className="mt-3 w-full rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60">
          {busy || "Save station"}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}
