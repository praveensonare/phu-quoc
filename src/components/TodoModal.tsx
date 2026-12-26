"use client";
import { formatEta, fmtWindow } from "@/lib/format";
import { transportOf } from "@/lib/transport";
import MediaMeta from "./MediaMeta";
import Modal from "./Modal";
import { getSupabase } from "@/lib/supabase";
import { deleteMedia } from "@/lib/media";
import type { Media, Station, Todo } from "@/lib/types";
import { useState } from "react";
import LocationPicker from "./builder/LocationPicker";
import ActualTimeField, { type When } from "./builder/ActualTimeField";
import { geocode } from "@/lib/geocode";
import type { Coords } from "@/lib/geo";

/** Everyone sees the entries; admins can delete them (new memories are added with the Upload button on the card). */
export default function TodoModal({
  station,
  todo,
  isAdmin,
  onClose,
  onChanged,
}: {
  station: Station;
  todo: Todo;
  isAdmin: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [loc, setLoc] = useState<Coords | null>(todo.lat != null && todo.lng != null ? { lat: todo.lat, lng: todo.lng } : null);
  const [saveMsg, setSaveMsg] = useState("");
  const [actual, setActual] = useState<When>({ date: todo.actual_date ?? "", time: todo.actual_time?.slice(0, 5) ?? "" });
  const [timeMsg, setTimeMsg] = useState("");
  /** Saves when the activity really happened, straight away. */
  async function saveActual(v: When) {
    const before = actual;
    setActual(v);
    if (v.date && !v.time && before.date === v.date) return; // still typing the time
    setTimeMsg("Saving…");
    const { error } = await getSupabase()!
      .from("station_todos")
      .update({ actual_date: v.date || null, actual_time: v.date && v.time ? v.time : null })
      .eq("id", todo.id);
    if (error) {
      setActual(before);
      return setTimeMsg(`Couldn't save the time: ${error.message}`);
    }
    setTimeMsg("✓ Time saved");
    onChanged();
  }
  /** Saves the activity's map location straight away. */
  async function saveLoc(c: Coords | null) {
    const before = loc;
    setLoc(c);
    setSaveMsg("Saving…");
    const { error } = await getSupabase()!.from("station_todos").update({ lat: c?.lat ?? null, lng: c?.lng ?? null }).eq("id", todo.id);
    if (error) {
      setLoc(before);
      return setSaveMsg(`Couldn't save the location: ${error.message}`);
    }
    setSaveMsg("✓ Location saved");
    onChanged();
  }

  async function remove(m: Media) {
    if (!confirm("Delete this entry?")) return;
    await deleteMedia(getSupabase()!, [m]);
    onChanged();
  }

  return (
    <Modal title={todo.text} onClose={onClose} size="lg">
      {todo.iconUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={todo.iconUrl} alt="" className="-mt-1 mb-3 h-24 w-24 rounded-xl object-cover shadow ring-1 ring-slate-200" />
      )}
      <p className="-mt-2 mb-4 text-sm text-slate-500">
        {station.name}
        {todo.due_date && (
          <span className="ml-2 rounded-full bg-teal-50 px-2 py-0.5 text-teal-700">
            🗓 {formatEta(todo.due_date, null)}
            {todo.due_time && `, ${fmtWindow(todo.due_time, todo.due_end_time)}`}
          </span>
        )}
      </p>
      {(todo.transport || todo.logistics) && (
        <p className="mb-4 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
          {todo.transport && <span className="mr-1">{transportOf(todo.transport).emoji}</span>}
          {todo.logistics ?? transportOf(todo.transport).label}
        </p>
      )}

      {isAdmin ? (
        <div className="mb-4">
          <p className="mb-1 text-xs font-medium text-slate-500">Location of this activity (used for the map in the journey)</p>
          <LocationPicker
            compact
            value={loc}
            onChange={(c) => saveLoc(c)}
            onFind={async () => {
              const c = await geocode(`${todo.text} ${station.name}`);
              if (c) await saveLoc(c);
              return !!c;
            }}
            findLabel="Find on map"
            near={station.lat != null && station.lng != null ? { lat: station.lat, lng: station.lng } : null}
            emptyText="No location (the journey will skip the map for this hop)"
          />
          {saveMsg && <p className={`mt-1 text-xs ${saveMsg.startsWith("✓") ? "text-teal-700" : saveMsg.startsWith("Saving") ? "text-slate-500" : "text-red-600"}`}>{saveMsg}</p>}
          <p className="mb-1 mt-3 text-xs font-medium text-slate-500">Actual time (when it really happened)</p>
          <ActualTimeField compact value={actual} onChange={saveActual} />
          {timeMsg && <p className={`mt-1 text-xs ${timeMsg.startsWith("✓") ? "text-teal-700" : timeMsg.startsWith("Saving") ? "text-slate-500" : "text-red-600"}`}>{timeMsg}</p>}
        </div>
      ) : (
        (loc || todo.actual_date) && (
          <p className="mb-4 text-sm text-slate-500">
            {todo.actual_date && <span className="mr-3">⏱ {formatEta(todo.actual_date, todo.actual_time)}</span>}
            {loc && <>📍{" "}
            <a href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=17/${loc.lat}/${loc.lng}`} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
              {loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}
            </a></>}
          </p>
        )
      )}

      {todo.media.length === 0 && <p className="mb-4 text-sm text-slate-500">Nothing added yet.</p>}
      <ul className="mb-4 space-y-4">
        {todo.media.map((m) => (
          <li key={m.id} className="rounded-xl bg-slate-50 p-3">
            {m.kind === "image" && m.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.url} alt={m.caption ?? ""} className="max-h-[55dvh] w-full rounded-lg object-contain" />
            )}
            {m.kind === "video" && m.url && <video src={m.url} controls className="max-h-[55dvh] w-full rounded-lg bg-black" />}
            <MediaMeta media={m} />
            {m.caption && <p className="mt-2 whitespace-pre-wrap text-slate-700">{m.caption}</p>}
            {isAdmin && (
              <button onClick={() => remove(m)} className="mt-2 text-sm text-red-600">Delete</button>
            )}
          </li>
        ))}
      </ul>

    </Modal>
  );
}
