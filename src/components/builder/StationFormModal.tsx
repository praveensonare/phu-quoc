"use client";
import { useState } from "react";
import { TRANSPORTS, type Transport } from "@/lib/transport";

type TodoDraft = { id?: string; text: string; date: string; time: string; endTime: string; transport: Transport | ""; logistics: string; lat: number | null; lng: number | null; actual: When;
  iconPath: string | null; iconPreview: string | null; iconBlob: Blob | null; iconCredit: Station["icon_credit"]; iconRemoved: boolean };
import TransportPicker from "./TransportPicker";
import PlaceSuggestions from "./PlaceSuggestions";
import Modal from "../Modal";
import ImageCropper from "../travellers/ImageCropper";
import IconPicker from "./IconPicker";
import LocationPicker, { type LocSource } from "./LocationPicker";
import ActualTimeField, { type When } from "./ActualTimeField";
import { getSupabase } from "@/lib/supabase";
import type { Coords } from "@/lib/geo";
import { geocode } from "@/lib/geocode";
import { deleteMedia, ICON_BUCKET } from "@/lib/media";
import type { ImageHit } from "@/lib/imageSearch";
import type { Station, Todo } from "@/lib/types";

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
  const [source, setSource] = useState<LocSource | null>(station?.lat != null ? "saved" : null);
  const [transport, setTransport] = useState<Transport>(station?.transport ?? "car");
  const [eta, setEta] = useState({ date: station?.eta_date ?? "", time: station?.eta_time?.slice(0, 5) ?? "" });
  const [actual, setActual] = useState<When>({ date: station?.actual_date ?? "", time: station?.actual_time?.slice(0, 5) ?? "" });
  // icon: current preview, newly cropped blob, credit, crop-in-progress
  const [iconPreview, setIconPreview] = useState<string | null>(station?.iconUrl ?? null);
  const [iconBlob, setIconBlob] = useState<Blob | null>(null);
  const [iconCredit, setIconCredit] = useState<Station["icon_credit"]>(station?.icon_credit ?? null);
  const [iconRemoved, setIconRemoved] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [pendingCredit, setPendingCredit] = useState<Station["icon_credit"]>(null);
  const [cropFor, setCropFor] = useState<"station" | number>("station"); // which card the crop in progress is for
  const [iconOpen, setIconOpen] = useState<number | null>(null); // activity whose icon picker is open
  const [todos, setTodos] = useState<TodoDraft[]>(
    (station?.todos ?? []).map((t) => ({
      id: t.id, text: t.text, date: t.due_date ?? "", time: t.due_time?.slice(0, 5) ?? "", endTime: t.due_end_time?.slice(0, 5) ?? "",
      transport: t.transport ?? "", logistics: t.logistics ?? "", lat: t.lat, lng: t.lng,
      actual: { date: t.actual_date ?? "", time: t.actual_time?.slice(0, 5) ?? "" },
      iconPath: t.icon_path, iconPreview: t.iconUrl, iconBlob: null, iconCredit: t.icon_credit, iconRemoved: false,
    })),
  );
  const [removed, setRemoved] = useState<string[]>([]);
  const [activeTodo, setActiveTodo] = useState<number | null>(null); // activity row whose name gets place suggestions
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  /** Looks the stop up by its title; true when found. */
  async function findFromTitle() {
    const g = name.trim() ? await geocode(name.trim()) : null;
    if (g) {
      setCoords(g);
      setSource("search");
    }
    return !!g;
  }

  async function pickHit(hit: ImageHit, target: "station" | number = "station") {
    setError("");
    setCropFor(target);
    try {
      const blob = await (await fetch(hit.thumb)).blob(); // same-origin blob so cropping is allowed
      setPendingCredit({ author: hit.author, license: hit.license, source: hit.source });
      setCropSrc(URL.createObjectURL(blob));
    } catch {
      setError("Could not load that photo. Try another or upload your own.");
    }
  }

  function pickFile(file: File, target: "station" | number = "station") {
    setCropFor(target);
    setPendingCredit(null);
    setCropSrc(URL.createObjectURL(file));
  }

  function iconCropped(blob: Blob) {
    if (cropFor !== "station") {
      const preview = URL.createObjectURL(blob);
      const credit = pendingCredit;
      setTodos((prev) => prev.map((x, j) => (j === cropFor ? { ...x, iconBlob: blob, iconPreview: preview, iconCredit: credit, iconRemoved: false } : x)));
      setCropSrc(null);
      return;
    }
    setIconBlob(blob);
    setIconPreview(URL.createObjectURL(blob));
    setIconCredit(pendingCredit);
    setIconRemoved(false);
    setCropSrc(null);
  }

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
      let icon_path = station?.icon_path ?? null;
      let icon_credit = station?.icon_credit ?? null;
      if (iconBlob) {
        setBusy("Uploading icon…");
        const path = `${tripId}/${crypto.randomUUID()}.jpg`;
        const { error } = await sb.storage.from(ICON_BUCKET).upload(path, iconBlob, { contentType: "image/jpeg" });
        if (error) throw error;
        if (icon_path) await sb.storage.from(ICON_BUCKET).remove([icon_path]);
        icon_path = path;
        icon_credit = iconCredit;
      } else if (iconRemoved && icon_path) {
        await sb.storage.from(ICON_BUCKET).remove([icon_path]);
        icon_path = null;
        icon_credit = null;
      }
      setBusy("Saving…");
      const fields = {
        name: name.trim(), description: description.trim() || null, lat: loc?.lat ?? null, lng: loc?.lng ?? null,
        icon_path, icon_credit, transport, eta_date: eta.date || null, eta_time: eta.date && eta.time ? eta.time : null, actual_date: actual.date || null, actual_time: actual.date && actual.time ? actual.time : null,
      };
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

      // To-dos: add new, rename changed, delete removed (their media goes with them).
      const clean = todos.map((t) => ({ ...t, text: t.text.trim() })).filter((t) => t.text);
      const keepIds = clean.flatMap((t) => (t.id ? [t.id] : []));
      const gone = (station?.todos ?? []).filter((t) => !keepIds.includes(t.id));
      await deleteMedia(sb, gone.flatMap((t) => t.media));
      const goneIcons = gone.flatMap((t) => (t.icon_path ? [t.icon_path] : []));
      if (goneIcons.length) await sb.storage.from(ICON_BUCKET).remove(goneIcons);
      if (gone.length) await sb.from("station_todos").delete().in("id", gone.map((t) => t.id));
      for (let i = 0; i < clean.length; i++) {
        const t = clean[i];
        const old = station?.todos.find((o) => o.id === t.id);
        // This activity's card icon: upload a new one, or delete the old file when removed/replaced.
        let iconPath = t.iconPath;
        let iconCredit = t.iconCredit;
        if (t.iconBlob) {
          setBusy("Uploading activity icon…");
          const path = `${tripId}/${crypto.randomUUID()}.jpg`;
          const { error } = await sb.storage.from(ICON_BUCKET).upload(path, t.iconBlob, { contentType: "image/jpeg" });
          if (error) throw error;
          if (iconPath) await sb.storage.from(ICON_BUCKET).remove([iconPath]);
          iconPath = path;
          iconCredit = t.iconCredit;
        } else if (t.iconRemoved && iconPath) {
          await sb.storage.from(ICON_BUCKET).remove([iconPath]);
          iconPath = null;
          iconCredit = null;
        }
        const fields = { ...schedule(t), icon_path: iconPath, icon_credit: iconCredit };
        if (!t.id) {
          const { error } = await sb.from("station_todos").insert({ station_id: id!, trip_id: tripId, text: t.text, position: (i + 1) * 1000, ...fields });
          if (error) throw error;
        } else if (!old || old.text !== t.text || old.position !== (i + 1) * 1000 || JSON.stringify(pickSchedule(old)) !== JSON.stringify(fields)) {
          const { error } = await sb.from("station_todos").update({ text: t.text, position: (i + 1) * 1000, ...fields }).eq("id", t.id);
          if (error) throw error;
        }
      }
      onSaved();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy("");
    }
  }

  const setTodoLoc = (i: number, c: Coords | null) => setTodos((prev) => prev.map((x, j) => (j === i ? { ...x, lat: c?.lat ?? null, lng: c?.lng ?? null } : x)));
  /** Looks an activity up by its name (near this stop); true when found. */
  async function findActivity(i: number) {
    const t = todos[i];
    const c = t.text.trim() ? await geocode(`${t.text.trim()} ${name.trim()}`) : null;
    if (c) setTodoLoc(i, c);
    return !!c;
  }

  const schedule = (t: TodoDraft) => ({
    due_date: t.date || null,
    due_time: t.date && t.time ? t.time : null,
    due_end_time: t.date && t.time && t.endTime ? t.endTime : null,
    transport: t.transport || null,
    logistics: t.logistics.trim() || null,
    lat: t.lat,
    lng: t.lng,
    actual_date: t.actual.date || null,
    actual_time: t.actual.date && t.actual.time ? t.actual.time : null,
  });
  const pickSchedule = (o: Todo) => ({
    due_date: o.due_date,
    due_time: o.due_time?.slice(0, 5) ?? null,
    due_end_time: o.due_end_time?.slice(0, 5) ?? null,
    transport: o.transport,
    logistics: o.logistics,
    lat: o.lat,
    lng: o.lng,
    actual_date: o.actual_date,
    actual_time: o.actual_time?.slice(0, 5) ?? null,
    icon_path: o.icon_path,
    icon_credit: o.icon_credit,
  });
  const input = "mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm";
  const label = "mb-1 block text-xs font-medium text-slate-500";
  const kept = (station?.media ?? []).filter((m) => !removed.includes(m.id));

  if (cropSrc) {
    return (
      <Modal title="Crop card icon" onClose={() => setCropSrc(null)}>
        <ImageCropper
          src={cropSrc}
          shape="rect"
          aspects={[{ label: "Square 1:1", value: 1 }, { label: "Landscape 4:3", value: 4 / 3 }]}
          onDone={iconCropped}
          onCancel={() => setCropSrc(null)}
        />
      </Modal>
    );
  }

  return (
    <Modal title={station ? `Edit ${station.name}` : "Add station"} onClose={onClose}>
      <form onSubmit={save}>
        <label className={label}>Station name</label>
        <input required value={name} onChange={(e) => setName(e.target.value)} className={input} placeholder="e.g. Sao Beach" />
        <PlaceSuggestions
          query={name}
          onPick={(h) => {
            setName(h.name);
            setCoords({ lat: h.lat, lng: h.lng });
            setSource("saved"); // the chosen place's own location: don't look it up again on save
          }}
        />

        <label className={label}>Description (optional)</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={input} />

        <label className={label}>Activities at this station (sub-stations) · each has its own time, transport and optional map location</label>
        <ul className="mb-2 space-y-2">
          {todos.map((t, i) => (
            <li key={t.id ?? `new-${i}`} className="rounded-xl bg-slate-50 p-2">
              <div className="flex items-center gap-2">
                <span className="text-teal-600">•</span>
                <input
                  value={t.text}
                  onChange={(e) => setTodos(todos.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                  placeholder="e.g. Ride the cable car"
                  onFocus={() => setActiveTodo(i)}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base sm:text-sm"
                />
                <button type="button" aria-label="Remove to-do" onClick={() => setTodos(todos.filter((_, j) => j !== i))} className="px-2 text-xl text-red-500">×</button>
              </div>
              <div className="mt-2 pl-5">
                <PlaceSuggestions
                  query={t.text}
                  near={coords}
                  active={activeTodo === i}
                  onPick={(h) => setTodos((prev) => prev.map((x, j) => (j === i ? { ...x, text: h.name, lat: h.lat, lng: h.lng } : x)))}
                />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 pl-5">
                <input
                  type="date"
                  aria-label="Activity date"
                  value={t.date}
                  onChange={(e) => setTodos(todos.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))}
                  className="col-span-3 min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-base sm:col-span-1 sm:text-sm"
                />
                <input
                  type="time"
                  aria-label="Start time"
                  value={t.time}
                  disabled={!t.date}
                  onChange={(e) => setTodos(todos.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))}
                  className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-base disabled:opacity-50 sm:text-sm"
                />
                <input
                  type="time"
                  aria-label="End time"
                  value={t.endTime}
                  disabled={!t.date || !t.time}
                  onChange={(e) => setTodos(todos.map((x, j) => (j === i ? { ...x, endTime: e.target.value } : x)))}
                  className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-base disabled:opacity-50 sm:text-sm"
                />
              </div>
              <div className="mt-2 space-y-2 pl-5">
                <select
                  aria-label="How to get to this activity"
                  value={t.transport}
                  onChange={(e) => setTodos(todos.map((x, j) => (j === i ? { ...x, transport: e.target.value as Transport | "" } : x)))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-base sm:text-sm"
                >
                  <option value="">How to get here: —</option>
                  {TRANSPORTS.map((m) => (
                    <option key={m.id} value={m.id}>{m.emoji} {m.label}</option>
                  ))}
                </select>
                <textarea
                  aria-label="Walking and logistics"
                  value={t.logistics}
                  rows={2}
                  placeholder="Walking & logistics, e.g. 5-min walk west to the canal dock"
                  onChange={(e) => setTodos(todos.map((x, j) => (j === i ? { ...x, logistics: e.target.value } : x)))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-base sm:text-sm"
                />
                <LocationPicker
                  compact
                  value={t.lat != null && t.lng != null ? { lat: t.lat, lng: t.lng } : null}
                  onChange={(c) => setTodoLoc(i, c)}
                  onFind={() => findActivity(i)}
                  findLabel="Find on map"
                  near={coords}
                  emptyText="No location (the journey will skip the map for this hop)"
                />
                <div>
                  <p className="mb-1 text-[11px] font-medium text-slate-500">Actual time (when it really happened)</p>
                  <ActualTimeField compact value={t.actual} onChange={(v) => setTodos((prev) => prev.map((x, j) => (j === i ? { ...x, actual: v } : x)))} />
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                  <div className="flex items-center gap-3">
                    {t.iconPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.iconPreview} alt="" className="h-14 w-14 rounded-lg object-cover ring-1 ring-slate-200" />
                    ) : (
                      <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 text-xl text-slate-400">🖼</span>
                    )}
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button type="button" onClick={() => setIconOpen(iconOpen === i ? null : i)} className="rounded-lg bg-slate-200 px-2.5 py-1.5 hover:bg-slate-300">
                        {iconOpen === i ? "Hide icon search" : t.iconPreview ? "🔎 Change icon" : "🔎 Find / upload icon"}
                      </button>
                      {t.iconPreview && (
                        <button
                          type="button"
                          onClick={() => setTodos((prev) => prev.map((x, j) => (j === i ? { ...x, iconPreview: null, iconBlob: null, iconCredit: null, iconRemoved: true } : x)))}
                          className="px-1 text-red-600"
                        >
                          Remove icon
                        </button>
                      )}
                    </div>
                  </div>
                  {iconOpen === i && (
                    <div className="mt-2">
                      <IconPicker
                        name={t.text}
                        autoSearch={!t.iconPreview}
                        onPickHit={(h) => pickHit(h, i)}
                        onPickFile={(f) => pickFile(f, i)}
                      />
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setTodos([...todos, { text: "", date: "", time: "", endTime: "", transport: "", logistics: "", lat: null, lng: null, actual: { date: "", time: "" }, iconPath: null, iconPreview: null, iconBlob: null, iconCredit: null, iconRemoved: false }])} className="mb-3 rounded-lg bg-slate-100 px-3 py-2 text-sm hover:bg-slate-200">
          + Add activity
        </button>

        <label className={label}>Card icon</label>
        {iconPreview && (
          <div className="mb-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={iconPreview} alt="" className="h-20 w-auto max-w-[8rem] rounded-lg object-cover ring-1 ring-slate-200" />
            <button type="button" onClick={() => { setIconPreview(null); setIconBlob(null); setIconCredit(null); setIconRemoved(true); }} className="text-sm text-red-600">
              Remove icon
            </button>
          </div>
        )}
        <IconPicker name={name} autoSearch={!station && !iconPreview} onPickHit={pickHit} onPickFile={pickFile} />

        {station?.kind !== "start" && (
          <>
            <label className={label}>How do you get here from the previous station?</label>
            <div className="mb-3"><TransportPicker value={transport} onChange={setTransport} /></div>
          </>
        )}
        <label className={label}>ETA (local time at the place)</label>
        <div className="mb-3 grid grid-cols-2 gap-2">
          <input type="date" value={eta.date} onChange={(e) => setEta({ ...eta, date: e.target.value })} className={input.replace("mb-3 ", "")} />
          <input type="time" value={eta.time} disabled={!eta.date} onChange={(e) => setEta({ ...eta, time: e.target.value })} className={input.replace("mb-3 ", "") + " disabled:opacity-50"} />
        </div>

        <label className={label}>Actual time (when you were really here)</label>
        <ActualTimeField value={actual} onChange={setActual} />

        <label className={label}>Location</label>
        <LocationPicker
          value={coords}
          source={source}
          onChange={(c, src) => {
            setCoords(c);
            setSource(src);
          }}
          onFind={findFromTitle}
          findLabel="Find from title"
          autoGps={!station}
          emptyText="No location yet — will be looked up from the title on save"
        />

        {kept.length > 0 && (
          <label className={label}>Photos & videos on this station (add more with the Upload button on its card)</label>
        )}
        {kept.length > 0 && (
          <ul className="mb-2 space-y-1 text-sm">
            {kept.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded bg-slate-50 px-2 py-1">
                <span>{m.kind === "image" ? "🖼️" : "🎬"} {m.path?.split("/").pop()}</span>
                <button type="button" onClick={() => setRemoved([...removed, m.id])} className="text-red-600">Remove</button>
              </li>
            ))}
          </ul>
        )}

        <button disabled={!!busy} className="mt-3 w-full rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60">
          {busy || "Save station"}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}
