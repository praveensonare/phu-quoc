"use client";
import { useState } from "react";
import Modal from "../Modal";
import FilePicker, { type PickItem } from "../FilePicker";
import { getSupabase } from "@/lib/supabase";
import { uploadMedia } from "@/lib/media";
import { localStamp } from "@/lib/capture";
import type { Station } from "@/lib/types";

const MAX_FILES = 20;
const MAX_BYTES = 50 * 1024 * 1024; // the storage bucket's per-file limit

/** One upload = up to 20 photos/videos sharing one title and description, tagged to the station or one of its activities. */
export default function UploadModal({ station, onClose, onDone }: { station: Station; onClose: () => void; onDone: () => void }) {
  const [files, setFiles] = useState<PickItem[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState(""); // "" = the station itself, else an activity id
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase()!;
    setError("");
    const tooBig = files.filter((f) => f.file.size > MAX_BYTES);
    if (tooBig.length) return setError(`Too large (50 MB max): ${tooBig.map((f) => f.file.name).join(", ")}. Remove them and try again.`);
    // The tagged activity's location if it has one, else the station's; no device GPS is needed.
    const todo = station.todos.find((t) => t.id === target);
    const at = todo?.lat != null && todo.lng != null ? todo : station;
    const where = at.lat != null && at.lng != null ? { lat: at.lat, lng: at.lng, loc_source: "station" as const } : { lat: null, lng: null, loc_source: null };
    const stamp = localStamp();
    const failed: string[] = [];
    for (let i = 0; i < files.length; i++) {
      setBusy(`Uploading ${i + 1} of ${files.length}…`);
      try {
        await uploadMedia(sb, station.trip_id, station.id, files[i].file, {
          todoId: todo?.id,
          details: { title, description, stamp, where },
        });
      } catch {
        failed.push(files[i].file.name);
      }
    }
    setBusy("");
    onDone();
    if (failed.length) {
      setFiles((prev) => prev.filter((f) => failed.includes(f.file.name)));
      setError(`${files.length - failed.length} uploaded. These failed, so tap Upload to retry: ${failed.join(", ")}`);
    } else onClose();
  }

  const field = "mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm";
  const label = "mb-1 block text-xs font-medium text-slate-500";
  return (
    <Modal title={`Upload memories · ${station.name}`} onClose={busy ? () => {} : onClose} size="lg">
      <form onSubmit={submit}>
        <label className={label}>Photos / videos (up to {MAX_FILES})</label>
        <FilePicker items={files} onChange={setFiles} disabled={!!busy} simple max={MAX_FILES} />

        <label className={label}>Title (optional)</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sunset at the pier" className={field} />
        <label className={label}>Description (optional)</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Shared by everything in this upload" className={field} />

        <label className={label}>Tag to</label>
        {station.todos.length ? (
          <select value={target} onChange={(e) => setTarget(e.target.value)} className={field}>
            <option value="">📍 {station.name} (the station)</option>
            {station.todos.map((t, i) => (
              <option key={t.id} value={t.id}>{i + 1}. {t.text}</option>
            ))}
          </select>
        ) : (
          <p className="mb-3 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600">📍 {station.name} (no activities yet, so it is tagged to the station)</p>
        )}

        <button disabled={!!busy || !files.length} className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50">
          {busy || (files.length ? `Upload ${files.length} ${files.length === 1 ? "file" : "files"}` : "Choose files to upload")}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}
