"use client";
import { useEffect, useMemo, useRef } from "react";

const key = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;
const COPY_LIMIT = 25 * 1024 * 1024;

/** Phone gallery pickers hand over lazy file handles that can go stale or repeat; photos are copied into memory straight away. */
const snapshot = async (f: File) =>
  f.type.startsWith("image/") && f.size <= COPY_LIMIT
    ? new File([await f.arrayBuffer()], f.name, { type: f.type, lastModified: f.lastModified })
    : f;

/** Multi-file picker that accumulates choices, previews each one, and lets you remove any before upload. */
export default function FilePicker({ files, onChange, disabled }: { files: File[]; onChange: (f: File[]) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => files.map((f) => ({ f, url: URL.createObjectURL(f) })), [files]);
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = ""; // so choosing the same photo again still fires, and no stale selection lingers
    const copies = await Promise.all(chosen.map(snapshot));
    const seen = new Set(files.map(key));
    onChange([...files, ...copies.filter((f) => !seen.has(key(f)) && seen.add(key(f)))]);
  }

  return (
    <div className="mb-3">
      <input ref={input} type="file" multiple accept="image/*,video/*" onChange={pick} disabled={disabled} className="hidden" />
      <button type="button" disabled={disabled} onClick={() => input.current?.click()} className="w-full rounded-lg border border-dashed border-teal-500 py-2.5 text-sm font-medium text-teal-700 hover:bg-teal-50 disabled:opacity-60">
        📷 Choose photos / videos
      </button>
      {previews.length > 0 && (
        <>
          <ul className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">
            {previews.map(({ f, url }) => (
              <li key={key(f)} className="relative aspect-square overflow-hidden rounded-lg bg-slate-200">
                {f.type.startsWith("video/") ? (
                  <video src={`${url}#t=0.1`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt={f.name} className="h-full w-full object-cover" />
                )}
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => onChange(files.filter((x) => x !== f))}
                  className="absolute right-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs text-white"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-slate-500">{files.length} selected</p>
        </>
      )}
    </div>
  );
}
