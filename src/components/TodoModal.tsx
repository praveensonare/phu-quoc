"use client";
import { useState } from "react";
import Modal from "./Modal";
import { getSupabase } from "@/lib/supabase";
import { deleteMedia, uploadMedia } from "@/lib/media";
import type { Media, Station, Todo } from "@/lib/types";

/** Everyone sees the entries; admins can add photos/videos with a caption, or a text note. */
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
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!files.length && !caption.trim()) return;
    const sb = getSupabase()!;
    setError("");
    try {
      if (files.length) {
        for (let i = 0; i < files.length; i++) {
          setBusy(`Uploading ${i + 1}/${files.length}…`);
          await uploadMedia(sb, station.trip_id, station.id, files[i], { todoId: todo.id, caption: caption.trim() });
        }
      } else {
        const { error } = await sb.from("station_media").insert({
          station_id: station.id, trip_id: station.trip_id, todo_id: todo.id, kind: "note", caption: caption.trim(),
        });
        if (error) throw error;
      }
      setCaption("");
      setFiles([]);
      (document.getElementById("todo-files") as HTMLInputElement | null)?.form?.reset();
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy("");
  }

  async function remove(m: Media) {
    if (!confirm("Delete this entry?")) return;
    await deleteMedia(getSupabase()!, [m]);
    onChanged();
  }

  return (
    <Modal title={todo.text} onClose={onClose} size="lg">
      <p className="-mt-2 mb-4 text-sm text-slate-500">{station.name}</p>

      {todo.media.length === 0 && <p className="mb-4 text-sm text-slate-500">Nothing added yet.</p>}
      <ul className="mb-4 space-y-4">
        {todo.media.map((m) => (
          <li key={m.id} className="rounded-xl bg-slate-50 p-3">
            {m.kind === "image" && m.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.url} alt={m.caption ?? ""} className="max-h-[55dvh] w-full rounded-lg object-contain" />
            )}
            {m.kind === "video" && m.url && <video src={m.url} controls className="max-h-[55dvh] w-full rounded-lg bg-black" />}
            {m.caption && <p className="mt-2 whitespace-pre-wrap text-slate-700">{m.caption}</p>}
            {isAdmin && (
              <button onClick={() => remove(m)} className="mt-2 text-sm text-red-600">Delete</button>
            )}
          </li>
        ))}
      </ul>

      {isAdmin && (
        <form onSubmit={add} className="border-t border-slate-200 pt-4">
          <label className="mb-1 block text-xs font-medium text-slate-500">Add photos / videos (optional)</label>
          <input
            id="todo-files"
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            className="mb-3 w-full text-sm"
          />
          <label className="mb-1 block text-xs font-medium text-slate-500">Caption / note</label>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={3}
            placeholder="Write something about this…"
            className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm"
          />
          <button
            disabled={!!busy || (!files.length && !caption.trim())}
            className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {busy || "Add"}
          </button>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </form>
      )}
    </Modal>
  );
}
