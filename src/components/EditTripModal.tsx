"use client";
import { useState } from "react";
import Modal from "./Modal";
import IconPicker from "./builder/IconPicker";
import ImageCropper from "./travellers/ImageCropper";
import { getSupabase } from "@/lib/supabase";
import type { ImageHit } from "@/lib/imageSearch";
import { tripsChanged, type Trip } from "@/lib/useTrip";
import { copyTravellersFromPhuQuoc } from "@/lib/travellers";
import { deleteTrip, saveTripIcon, tripIconUrl } from "@/lib/tripAdmin";

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "trip";

type Credit = Trip["icon_credit"];

/**
 * Edit a trip, or (with no `trip`) create a new one; new trips get Start and Finish cards and the family automatically.
 * The trip picture can be found on the web or uploaded, then cropped; it can be changed or removed. Admins can also
 * delete the trip here.
 */
export default function EditTripModal({
  trip, onClose, onSaved, onDeleted,
}: {
  trip?: Trip;
  onClose: () => void;
  onSaved: (t: Trip) => void;
  onDeleted?: (t: Trip) => void;
}) {
  const sb = getSupabase();
  const today = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState(trip?.title ?? "");
  const [location, setLocation] = useState(trip?.location ?? "");
  const [start, setStart] = useState(trip?.start_date ?? today);
  const [end, setEnd] = useState(trip?.end_date ?? today);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");

  // Trip picture: what shows now, a newly cropped one, or removed.
  const [preview, setPreview] = useState<string | null>(trip && sb ? tripIconUrl(sb, trip) : null);
  const [iconBlob, setIconBlob] = useState<Blob | null>(null);
  const [credit, setCredit] = useState<Credit>(trip?.icon_credit ?? null);
  const [iconRemoved, setIconRemoved] = useState(false);
  const [crop, setCrop] = useState<{ src: string; credit: Credit } | null>(null);
  const [picking, setPicking] = useState(!trip?.icon_path);

  // Delete: type the trip's name to confirm.
  const [deleting, setDeleting] = useState(false);
  const [confirmName, setConfirmName] = useState("");

  async function pickHit(hit: ImageHit) {
    setMsg("");
    try {
      const blob = await (await fetch(hit.thumb)).blob(); // same-origin blob so cropping is allowed
      setCrop({ src: URL.createObjectURL(blob), credit: { author: hit.author, license: hit.license, source: hit.source } });
    } catch {
      setMsg("Could not load that photo. Try another or upload your own.");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (end < start) return setMsg("The end date is before the start date.");
    setBusy("Saving…");
    setMsg("");
    const db = sb!;
    const fields = { title: title.trim(), location: location.trim() || null, start_date: start, end_date: end };
    const { data, error } = trip
      ? await db.from("trips").update(fields).eq("id", trip.id).select().single()
      : await db.from("trips").insert({ ...fields, slug: `${slugify(title)}-${crypto.randomUUID().slice(0, 4)}` }).select().single();
    if (error || !data) {
      setBusy("");
      return setMsg(error?.message ?? "Could not save the trip.");
    }
    let saved = data as Trip;
    if (!trip) await copyTravellersFromPhuQuoc(db, saved.id).catch(() => 0); // same family on the new trip
    try {
      if (iconBlob) {
        setBusy("Uploading picture…");
        saved = { ...saved, ...(await saveTripIcon(db, saved.id, trip?.icon_path, { blob: iconBlob, credit })) };
      } else if (iconRemoved && trip?.icon_path) {
        saved = { ...saved, ...(await saveTripIcon(db, saved.id, trip.icon_path, "remove")) };
      }
    } catch (err) {
      setBusy("");
      tripsChanged();
      onSaved(saved);
      return setMsg(`The trip was saved, but not its picture: ${(err as Error).message}`);
    }
    setBusy("");
    tripsChanged(); // cards and menus re-sort by the new dates and show the new picture
    onSaved(saved);
    onClose();
  }

  async function remove() {
    if (!trip) return;
    setBusy("Deleting…");
    setMsg("");
    try {
      await deleteTrip(sb!, trip);
      tripsChanged();
      onDeleted?.(trip);
      onClose();
    } catch (err) {
      setBusy("");
      setMsg((err as Error).message);
    }
  }

  if (crop) {
    return (
      <Modal title="Crop trip picture" onClose={() => setCrop(null)}>
        <ImageCropper
          src={crop.src}
          shape="rect"
          aspects={[{ label: "Landscape 4:3", value: 4 / 3 }, { label: "Square 1:1", value: 1 }, { label: "Wide 16:9", value: 16 / 9 }]}
          onDone={(blob) => {
            setIconBlob(blob);
            setPreview(URL.createObjectURL(blob));
            setCredit(crop.credit);
            setIconRemoved(false);
            setPicking(false);
            setCrop(null);
          }}
          onCancel={() => setCrop(null)}
        />
      </Modal>
    );
  }

  const input = "mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm";
  const label = "text-xs text-slate-500";
  return (
    <Modal title={trip ? "Edit trip" : "New trip"} onClose={busy ? () => {} : onClose}>
      <form onSubmit={save}>
        <label className={label}>Title</label>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Christmas Eve" className={input} />
        <label className={label}>Location (used for place search and the weather)</label>
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Singapore" className={input} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Start date</label>
            <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className={input} />
          </div>
          <div>
            <label className={label}>End date</label>
            <input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} className={input} />
          </div>
        </div>

        <label className={label}>Trip picture (shown on the trip&apos;s card)</label>
        {preview ? (
          <div className="mb-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="h-20 w-28 rounded-lg object-cover ring-1 ring-slate-200" />
            <div className="flex flex-col gap-1.5 text-sm">
              <button type="button" onClick={() => setPicking((p) => !p)} className="rounded-lg bg-slate-100 px-3 py-1.5 hover:bg-slate-200">
                {picking ? "Hide search" : "🔎 Change picture"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setIconBlob(null);
                  setCredit(null);
                  setIconRemoved(true);
                  setPicking(true);
                }}
                className="rounded-lg bg-red-50 px-3 py-1.5 text-red-600 hover:bg-red-100"
              >
                🗑 Remove picture
              </button>
            </div>
          </div>
        ) : (
          <p className="mb-2 text-xs text-slate-500">No picture yet: search the internet or upload your own, then crop it.</p>
        )}
        {credit && preview && (
          <p className="-mt-1 mb-2 text-[11px] text-slate-500">
            📷 <a href={credit.source} target="_blank" rel="noreferrer" className="underline">{credit.author}</a>, {credit.license}
          </p>
        )}
        {picking && (
          <IconPicker
            name={title}
            autoSearch={!preview}
            onPickHit={pickHit}
            onPickFile={(f) => setCrop({ src: URL.createObjectURL(f), credit: null })}
          />
        )}

        <button disabled={!!busy} className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50">
          {busy || (trip ? "Save" : "Create trip")}
        </button>
        {msg && <p className="mt-3 text-sm text-red-600">{msg}</p>}
      </form>

      {trip && (
        <div className="mt-5 border-t border-slate-200 pt-4">
          {!deleting ? (
            <button type="button" onClick={() => setDeleting(true)} className="w-full rounded-lg bg-red-50 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100">
              🗑 Delete trip…
            </button>
          ) : (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
              <p className="font-semibold">Delete “{trip.title}” for everyone?</p>
              <p className="mt-1 text-xs">
                Its stops, activities, photos, videos and notes are deleted for good. Traveller photos used by other trips are kept.
                Type the trip&apos;s name to confirm.
              </p>
              <input
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                placeholder={trip.title}
                aria-label="Type the trip's name to confirm"
                className="mt-2 w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-base sm:text-sm"
              />
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => { setDeleting(false); setConfirmName(""); }} className="flex-1 rounded-lg bg-white py-2 text-slate-700 ring-1 ring-slate-300">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!!busy || confirmName.trim().toLowerCase() !== trip.title.trim().toLowerCase()}
                  onClick={remove}
                  className="flex-1 rounded-lg bg-red-600 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-40"
                >
                  {busy === "Deleting…" ? busy : "Delete for good"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
