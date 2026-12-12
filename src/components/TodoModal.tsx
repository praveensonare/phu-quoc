"use client";
import { formatEta, fmtWindow } from "@/lib/format";
import { transportOf } from "@/lib/transport";
import MediaMeta from "./MediaMeta";
import Modal from "./Modal";
import { getSupabase } from "@/lib/supabase";
import { deleteMedia } from "@/lib/media";
import type { Media, Station, Todo } from "@/lib/types";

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
