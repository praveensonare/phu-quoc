"use client";
import { useState } from "react";
import { downloadOne } from "@/lib/download";

/** "⬇ Download" for the photo or video on screen (shown while the journey is paused). */
export default function DownloadButton({ item, name }: { item: { url?: string; path?: string | null; kind: string }; name: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 z-[31] mt-9 flex justify-center">
      <button
        disabled={state === "busy"}
        onClick={async () => {
          setState("busy");
          try {
            await downloadOne(item, name);
            setState("done");
          } catch {
            setState("error");
          }
        }}
        className="rise pointer-events-auto rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-teal-800 shadow-xl hover:bg-teal-50 disabled:opacity-70 sm:text-base"
      >
        {state === "busy" ? "Downloading…" : state === "done" ? "✓ Saved — download again" : state === "error" ? "Couldn't download — try again" : `⬇ Download this ${item.kind === "video" ? "video" : "photo"}`}
      </button>
    </div>
  );
}
