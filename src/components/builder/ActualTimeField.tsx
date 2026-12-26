"use client";
import { localStamp } from "@/lib/capture";
import { formatEta } from "@/lib/format";

export type When = { date: string; time: string }; // "YYYY-MM-DD", "HH:MM" (local time at the place); "" = not set

/**
 * When we were really at a stop or did an activity: "Now" takes the device's clock, or type the date and time.
 * (It is also filled in automatically from the device's clock when the first photo, video or note is added.)
 */
export default function ActualTimeField({ value, onChange, compact = false }: { value: When; onChange: (v: When) => void; compact?: boolean }) {
  const now = () => {
    const s = localStamp();
    onChange({ date: s.taken_date, time: s.taken_time.slice(0, 5) });
  };
  const box = `min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-base disabled:opacity-50 sm:text-sm`;
  const shown = formatEta(value.date || null, value.time || null);
  return (
    <div className={`${compact ? "" : "mb-3 "}rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200`}>
      <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600 ${compact ? "text-xs" : "text-sm"}`}>
        {shown ? <span>⏱ {shown}</span> : <span className="text-slate-400">Not yet — set automatically by the first photo, video or note</span>}
        {shown && <button type="button" aria-label="Clear actual time" onClick={() => onChange({ date: "", time: "" })} className="text-red-500">✕</button>}
      </div>
      <div className="mt-2 grid grid-cols-[auto_1fr_1fr] gap-1.5">
        <button type="button" onClick={now} className={`rounded-lg bg-slate-200 px-2.5 py-1.5 hover:bg-slate-300 ${compact ? "text-xs" : "text-sm"}`}>🕒 Now</button>
        <input type="date" aria-label="Actual date" value={value.date} onChange={(e) => onChange({ date: e.target.value, time: e.target.value ? value.time : "" })} className={box} />
        <input type="time" aria-label="Actual time" value={value.time} disabled={!value.date} onChange={(e) => onChange({ ...value, time: e.target.value })} className={box} />
      </div>
    </div>
  );
}
