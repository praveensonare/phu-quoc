"use client";
import { useState } from "react";
import Modal from "./Modal";
import { getSupabase } from "@/lib/supabase";
import type { Trip } from "@/lib/useTrip";

export default function EditTripModal({ trip, onClose, onSaved }: { trip: Trip; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(trip.title);
  const [start, setStart] = useState(trip.start_date);
  const [end, setEnd] = useState(trip.end_date);
  const [msg, setMsg] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await getSupabase()!.from("trips").update({ title, start_date: start, end_date: end }).eq("id", trip.id);
    if (error) return setMsg(error.message);
    onSaved();
    onClose();
  }

  const input = "mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm";
  return (
    <Modal title="Edit trip" onClose={onClose}>
      <form onSubmit={save}>
        <label className="text-xs text-slate-500">Title</label>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
        <label className="text-xs text-slate-500">Start date</label>
        <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className={input} />
        <label className="text-xs text-slate-500">End date</label>
        <input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} className={input} />
        <button className="w-full rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700">Save</button>
        {msg && <p className="mt-3 text-sm text-red-600">{msg}</p>}
      </form>
    </Modal>
  );
}
