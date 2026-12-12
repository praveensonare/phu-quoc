"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { localStamp } from "@/lib/capture";
import { getPosition } from "@/lib/geo";
import { formatEta } from "@/lib/format";

/** A chosen file plus what the admin says about it; `stamp` is the device's local date/time when it was picked. */
export type PickItem = { id: string; file: File; title: string; description: string; stamp: ReturnType<typeof localStamp> };

const key = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;
const COPY_LIMIT = 25 * 1024 * 1024;

/** Phone gallery pickers hand over lazy file handles that can go stale or repeat; photos are copied into memory straight away. */
async function snapshot(f: File): Promise<{ file: File; hash: string | null }> {
  if (!f.type.startsWith("image/") || f.size > COPY_LIMIT) return { file: f, hash: null };
  const buf = await f.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-1", buf).catch(() => null);
  const hash = digest ? Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("") : null;
  return { file: new File([buf], f.name, { type: f.type, lastModified: f.lastModified }), hash };
}

/** Multi-file picker: previews each file and takes a title and description for it. */
export default function FilePicker({
  items, onChange, disabled, simple = false, max = Infinity,
}: {
  items: PickItem[];
  onChange: (i: PickItem[]) => void;
  disabled?: boolean;
  simple?: boolean; // thumbnails only: one shared title/description is asked elsewhere
  max?: number; // most files that can be chosen
}) {
  const input = useRef<HTMLInputElement>(null);
  // Some phone browsers fire the change event twice; always work from the latest list, updated synchronously.
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  }, [items]);
  const [inputKey, setInputKey] = useState(0); // a fresh <input> each time so the gallery reloads
  const [single, setSingle] = useState(false);
  const [notice, setNotice] = useState("");
  const hashes = useRef(new Map<string, string>()); // item id -> content hash
  const commit = (next: PickItem[]) => {
    latest.current = next;
    onChange(next);
  };
  const previews = useMemo(() => items.map((it) => URL.createObjectURL(it.file)), [items]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = ""; // so choosing the same photo again still fires, and no stale selection lingers
    const stamp = localStamp();
    if (!simple) getPosition().catch(() => {}); // ask for location permission now; the position itself is read when saving
    setInputKey((k) => k + 1);
    const copies: { file: File; hash: string | null }[] = [];
    for (const f of chosen) copies.push(await snapshot(f)); // one at a time: gentler on phone galleries
    const seenKeys = new Set(latest.current.map((i) => key(i.file)));
    const seenHashes = new Set(latest.current.flatMap((i) => (hashes.current.get(i.id) ? [hashes.current.get(i.id)!] : [])));
    let skipped = 0;
    const fresh: PickItem[] = [];
    for (const { file, hash } of copies) {
      // Same name/size/date, or byte-for-byte the same picture: skip it.
      if (seenKeys.has(key(file)) || (hash && seenHashes.has(hash))) {
        skipped++;
        continue;
      }
      seenKeys.add(key(file));
      if (hash) seenHashes.add(hash);
      const id = crypto.randomUUID();
      if (hash) hashes.current.set(id, hash);
      fresh.push({ id, file, title: "", description: "", stamp });
    }
    const room = Math.max(0, max - latest.current.length);
    const over = fresh.length - room;
    const notes = [];
    if (skipped) notes.push(`${skipped} copy/copies of a photo already chosen were skipped. If your phone keeps returning the same picture, use “Pick one at a time” below.`);
    if (over > 0) notes.push(`Only ${max} files fit in one upload, so ${over} were left out.`);
    setNotice(notes.join(" "));
    if (fresh.length) commit([...latest.current, ...fresh.slice(0, room)]);
  }

  const set = (i: number, patch: Partial<PickItem>) => commit(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const field = "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-sm";

  return (
    <div className="mb-3">
      <input key={inputKey} ref={input} type="file" multiple={!single} accept="image/*,video/*" onChange={pick} disabled={disabled} className="hidden" />
      <button type="button" disabled={disabled} onClick={() => input.current?.click()} className="w-full rounded-lg border border-dashed border-teal-500 py-2.5 text-sm font-medium text-teal-700 hover:bg-teal-50 disabled:opacity-60">
        📷 Choose photos / videos
      </button>
      {notice && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{notice}</p>}
      <button type="button" onClick={() => setSingle((s) => !s)} className="mt-1 text-xs text-slate-500 underline underline-offset-2">
        {single ? "Pick several at once" : "Pick one at a time"} {single && "(on: one photo per tap)"}
      </button>
      {simple && items.length > 0 && (
        <>
          <p className="mt-2 text-xs text-slate-500">{items.length}{Number.isFinite(max) ? ` / ${max}` : ""} selected</p>
          <ul className="mt-1 grid grid-cols-4 gap-2 sm:grid-cols-5">
            {items.map((it, i) => (
              <li key={it.id} className="relative aspect-square overflow-hidden rounded-lg bg-slate-200">
                {it.file.type.startsWith("video/") ? (
                  <video src={`${previews[i]}#t=0.1`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previews[i]} alt={it.file.name} className="h-full w-full object-cover" />
                )}
                {it.file.type.startsWith("video/") && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] text-white">▶</span>}
                <button type="button" aria-label={`Remove ${it.file.name}`} onClick={() => commit(items.filter((_, j) => j !== i))} className="absolute right-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs text-white">✕</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {!simple && items.length > 0 && (
        <ul className="mt-2 space-y-2">
          {items.map((it, i) => (
            <li key={it.id} className="flex gap-2 rounded-xl bg-slate-50 p-2">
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
              <button type="button" aria-label={`Remove ${it.file.name}`} onClick={() => commit(items.filter((_, j) => j !== i))} className="self-start px-1 text-lg text-red-500">✕</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
