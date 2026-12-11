"use client";
import { useState } from "react";
import Modal from "../Modal";
import MediaMeta from "../MediaMeta";
import { getSupabase } from "@/lib/supabase";
import { BUCKET } from "@/lib/media";
import { useUser } from "@/lib/useUser";
import type { Media } from "@/lib/types";

export default function MediaViewer({ media, title, onClose }: { media: Media; title: string; onClose: () => void }) {
  const user = useUser();
  const [err, setErr] = useState("");

  async function download() {
    const { data, error } = await getSupabase()!.storage.from(BUCKET).createSignedUrl(media.path!, 60, { download: true });
    if (error || !data) return setErr(error?.message ?? "Download failed");
    window.location.href = data.signedUrl;
  }

  return (
    <Modal title={title} onClose={onClose} size="lg">
      {media.kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={media.url} alt={title} className="max-h-[65vh] w-full rounded-lg object-contain" />
      ) : (
        <video src={media.url} controls autoPlay className="max-h-[65vh] w-full rounded-lg bg-black" />
      )}
      <MediaMeta media={media} />
      {media.caption && <p className="mt-2 whitespace-pre-wrap text-slate-700">{media.caption}</p>}
      <div className="mt-4 text-sm">
        {user ? (
          <button onClick={download} className="rounded-lg bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700">
            ⬇ Download
          </button>
        ) : (
          <span className="text-slate-500">Log in to download.</span>
        )}
        {err && <span className="ml-3 text-red-600">{err}</span>}
      </div>
    </Modal>
  );
}
