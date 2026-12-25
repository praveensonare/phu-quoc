"use client";
import { BUCKET } from "./media";
import { getSupabase } from "./supabase";
import type { Station } from "./types";

/** A file name that works on every computer and phone. */
const safe = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "photo";
const extOf = (path: string | null | undefined, fallback: string) => (path?.split(".").pop() || fallback).toLowerCase();

/** Fetches a stored file: through its link, or a fresh one if that link has expired. */
async function fetchFile(url: string | undefined, path: string | null | undefined): Promise<Blob> {
  if (url) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return r.blob();
  }
  const sb = getSupabase();
  if (!sb || !path) throw new Error("This file can't be downloaded right now.");
  const { data, error } = await sb.storage.from(BUCKET).download(path);
  if (error || !data) throw new Error("This file can't be downloaded right now.");
  return data;
}

/** Hands a file to the browser's download (saved in the phone's or computer's Downloads). */
function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

/** Downloads one photo or video, named after the trip and where it was taken. */
export async function downloadOne(item: { url?: string; path?: string | null; kind: string }, name: string) {
  const blob = await fetchFile(item.url, item.path);
  save(blob, `${safe(name)}.${extOf(item.path, item.kind === "video" ? "mp4" : "jpg")}`);
}

type Entry = { name: string; url?: string; path: string | null };

/** Every photo and video of the trip, in journey order: "03 Grand World - Canal walk - 2.webp". */
export function tripFiles(stations: Station[]): Entry[] {
  const out: Entry[] = [];
  const pad = (n: number) => String(n).padStart(2, "0");
  const files = (ms: Station["media"]) =>
    [...ms].filter((m) => (m.kind === "image" || m.kind === "video") && m.path).sort((a, b) => a.created_at.localeCompare(b.created_at));
  stations.forEach((s, i) => {
    const stop = `${pad(i + 1)} ${safe(s.name)}`;
    files(s.media).forEach((m, k) => out.push({ name: `${stop} - ${k + 1}.${extOf(m.path, "jpg")}`, url: m.url, path: m.path }));
    s.todos.forEach((t) =>
      files(t.media).forEach((m, k) => out.push({ name: `${stop} - ${safe(t.text)} - ${k + 1}.${extOf(m.path, "jpg")}`, url: m.url, path: m.path })),
    );
  });
  return out;
}

/**
 * Downloads every photo and video of the trip as one ZIP. Where the browser can write straight to a file
 * (desktop Chrome/Edge) it streams to disk, so even a big trip doesn't fill the memory; elsewhere it builds the
 * ZIP first. Files that fail are skipped; returns how many were saved.
 */
export async function downloadTrip(title: string, stations: Station[], onProgress: (done: number, total: number) => void) {
  const entries = tripFiles(stations);
  if (!entries.length) throw new Error("No photos or videos to download yet.");
  const { downloadZip } = await import("client-zip"); // loaded only when someone downloads
  let done = 0;
  let saved = 0;
  onProgress(0, entries.length);
  async function* files() {
    for (const e of entries) {
      try {
        const blob = await fetchFile(e.url, e.path);
        saved++;
        yield { name: e.name, input: blob };
      } catch {
        // skip a file that can't be fetched
      }
      onProgress(++done, entries.length);
    }
  }
  const zipName = `${safe(title)}.zip`;
  const picker = (window as unknown as { showSaveFilePicker?: (o: object) => Promise<FileSystemFileHandle> }).showSaveFilePicker;
  if (picker) {
    let handle: FileSystemFileHandle | null = null;
    try {
      handle = await picker({ suggestedName: zipName, types: [{ description: "ZIP archive", accept: { "application/zip": [".zip"] } }] });
    } catch (err) {
      if ((err as Error).name === "AbortError") return 0; // the person cancelled
    }
    if (handle) {
      await downloadZip(files()).body!.pipeTo(await handle.createWritable());
      return saved;
    }
  }
  save(await downloadZip(files()).blob(), zipName);
  return saved;
}
