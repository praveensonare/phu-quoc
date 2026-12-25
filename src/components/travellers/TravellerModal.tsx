"use client";
import { useState } from "react";
import Modal from "../Modal";
import ImageCropper from "./ImageCropper";
import { getSupabase } from "@/lib/supabase";
import { AVATAR_BUCKET, type Traveller } from "@/lib/useTravellers";
import { removePhotoIfUnused } from "@/lib/travellers";

type Props = {
  tripId: string;
  traveller?: Traveller; // edit; omit to add
  nextPosition: number;
  onClose: () => void;
  onSaved: () => void;
};

export default function TravellerModal({ tripId, traveller, nextPosition, onClose, onSaved }: Props) {
  const [name, setName] = useState(traveller?.name ?? "");
  const [cropSrc, setCropSrc] = useState<string | null>(null); // picked, being cropped
  const [blob, setBlob] = useState<Blob | null>(null); // cropped, ready to upload
  const [preview, setPreview] = useState<string | null>(traveller?.photoUrl ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function onCropped(b: Blob) {
    setBlob(b);
    setPreview(URL.createObjectURL(b));
    setCropSrc(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase()!;
    setBusy(true);
    setError("");
    try {
      let photo_path = traveller?.photo_path ?? null;
      if (blob) {
        const path = `${tripId}/${crypto.randomUUID()}.jpg`; // new name each time -> no stale cache
        const { error } = await sb.storage.from(AVATAR_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        photo_path = path;
      }
      const fields = { name: name.trim(), photo_path };
      const { error } = traveller
        ? await sb.from("travellers").update(fields).eq("id", traveller.id)
        : await sb.from("travellers").insert({ trip_id: tripId, position: nextPosition, ...fields });
      if (error) throw error;
      // The old photo goes only if no other trip's traveller still shows it (trips share their travellers' photos).
      if (blob && traveller?.photo_path) await removePhotoIfUnused(sb, traveller.photo_path);
      onSaved();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  async function remove() {
    if (!traveller || !confirm(`Remove ${traveller.name}?`)) return;
    const sb = getSupabase()!;
    await sb.from("travellers").delete().eq("id", traveller.id);
    await removePhotoIfUnused(sb, traveller.photo_path);
    onSaved();
    onClose();
  }

  return (
    <Modal title={traveller ? "Edit traveller" : "Add traveller"} onClose={onClose}>
      {cropSrc ? (
        <ImageCropper src={cropSrc} onDone={onCropped} onCancel={() => setCropSrc(null)} />
      ) : (
        <form onSubmit={save}>
          <div className="mb-4 flex flex-col items-center gap-3">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-32 w-32 rounded-full object-cover ring-2 ring-teal-500" />
            ) : (
              <div className="flex h-32 w-32 items-center justify-center rounded-full bg-slate-100 text-5xl">👤</div>
            )}
            <label className="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-sm hover:bg-slate-200">
              {preview ? "Change photo" : "Upload photo"}
              <input type="file" accept="image/*" hidden onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = ""; // so the gallery opens fresh next time
                if (f) setCropSrc(URL.createObjectURL(f));
              }} />
            </label>
          </div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm" />
          <button disabled={busy} className="w-full rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60">
            {busy ? "Saving…" : "Save"}
          </button>
          {traveller && (
            <button type="button" onClick={remove} className="mt-2 w-full rounded-lg bg-red-50 py-2 text-sm text-red-600 hover:bg-red-100">
              Remove traveller
            </button>
          )}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </form>
      )}
    </Modal>
  );
}
