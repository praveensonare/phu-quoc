"use client";
import { useState } from "react";
import Modal from "./Modal";
import { getSupabase } from "@/lib/supabase";
import { tripsChanged, type Trip } from "@/lib/useTrip";
import { copyTravellersFromPhuQuoc } from "@/lib/travellers";

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "trip";

/** Edit a trip, or (with no `trip`) create a new one; new trips get Start and Finish cards automatically. */
export default function EditTripModal({ trip, onClose, onSaved }: { trip?: Trip; onClose: () => void; onSaved: (t: Trip) => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState(trip?.title ?? "");
  const [location, setLocation] = useState(trip?.location ?? "");
  const [start, setStart] = useState(trip?.start_date ?? today);
  const [end, setEnd] = useState(trip?.end_date ?? today);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (end < start) return setMsg("The end date is before the start date.");
    setBusy(true);
    const sb = getSupabase()!;
    const fields = { title: title.trim(), location: location.trim() || null, start_date: start, end_date: end };
    const { data, error } = trip
      ? await sb.from("trips").update(fields).eq("id", trip.id).select().single()
      : await sb.from("trips").insert({ ...fields, slug: `${slugify(title)}-${crypto.randomUUID().slice(0, 4)}` }).select().single();
    if (!error && !trip && data) await copyTravellersFromPhuQuoc(sb, data.id).catch(() => 0); // same family on the new trip
    setBusy(false);
    if (error) return setMsg(error.message);
    tripsChanged(); // cards and menus re-sort by the new dates
    onSaved(data as Trip);
    onClose();
  }

  const input = "mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm";
  return (
    <Modal title={trip ? "Edit trip" : "New trip"} onClose={onClose}>
      <form onSubmit={save}>
        <label className="text-xs text-slate-500">Title</label>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Christmas Eve" className={input} />
        <label className="text-xs text-slate-500">Location (used for place search and the weather)</label>
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Singapore" className={input} />
        <label className="text-xs text-slate-500">Start date</label>
        <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className={input} />
        <label className="text-xs text-slate-500">End date</label>
        <input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} className={input} />
        <button disabled={busy} className="w-full rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50">
          {trip ? "Save" : "Create trip"}
        </button>
        {msg && <p className="mt-3 text-sm text-red-600">{msg}</p>}
      </form>
    </Modal>
  );
}
