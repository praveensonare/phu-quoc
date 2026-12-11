"use client";
import { useEffect, useMemo, useRef } from "react";
import { localStamp } from "@/lib/capture";
import { getPosition } from "@/lib/geo";
import { formatEta } from "@/lib/format";

/** A chosen file plus what the admin says about it; `stamp` is the device's local date/time when it was picked. */
export type PickItem = { file: File; title: string; description: string; stamp: ReturnType<typeof localStamp> };

const key = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;
const COPY_LIMIT = 25 * 1024 * 1024;

/** Phone gallery pickers hand over lazy file handles that can go stale or repeat; photos are copied into memory straight away. */
const snapshot = async (f: File) =>
  f.type.startsWith("image/") && f.size <= COPY_LIMIT
    ? new File([await f.arrayBuffer()], f.name, { type: f.type, lastModified: f.lastModified })
    : f;

/** Multi-file picker: previews each file and takes a title and description for it. */
export default function FilePicker({ items, onChange, disabled }: { items: PickItem[]; onChange: (i: PickItem[]) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => items.map((it) => URL.createObjectURL(it.file)), [items]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = ""; // so choosing the same photo again still fires, and no stale selection lingers
    const stamp = localStamp();
    getPosition().catch(() => {}); // ask for location permission now; the position itself is read when saving
    const copies = await Promise.all(chosen.map(snapshot));
    const seen = new Set(items.map((i) => key(i.file)));
    const fresh = copies.filter((f) => !seen.has(key(f)) && seen.add(key(f))).map((file) => ({ file, title: "", description: "", stamp }));
    onChange([...items, ...fresh]);
  }

  const set = (i: number, patch: Partial<PickItem>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const field = "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-sm";

  return (
    <div className="mb-3">
      <input ref={input} type="file" multiple accept="image/*,video/*" onChange={pick} disabled={disabled} className="hidden" />
      <button type="button" disabled={disabled} onClick={() => input.current?.click()} className="w-full rounded-lg border border-dashed border-teal-500 py-2.5 text-sm font-medium text-teal-700 hover:bg-teal-50 disabled:opacity-60">
        📷 Choose photos / videos
      </button>
      {items.length > 0 && (
        <ul className="mt-2 space-y-2">
          {items.map((it, i) => (
            <li key={key(it.file)} className="flex gap-2 rounded-xl bg-slate-50 p-2">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                {it.file.type.startsWith("video/") ? (
                  <video src={`${previews[i]}#t=0.1`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previews[i]} alt={it.file.name} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <input value={it.title} onChange={(e) => set(i, { title: e.target.value })} placeholder="Title" aria-label="Title" className={field} />
                <textarea value={it.description} onChange={(e) => set(i, { description: e.target.value })} placeholder="Description" aria-label="Description" rows={2} className={field} />
                <p className="text-[11px] text-slate-500">🗓 {formatEta(it.stamp.taken_date, it.stamp.taken_time)} · 📍 device location when saving, else the station</p>
              </div>
              <button type="button" aria-label={`Remove ${it.file.name}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="self-start px-1 text-lg text-red-500">✕</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
