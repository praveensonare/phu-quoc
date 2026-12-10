import { stops } from "@/data/trip";

export default function StopList() {
  return (
    <ol className="space-y-3">
      {stops.map((s) => (
        <li key={s.id} className="flex gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
            {s.id}
          </span>
          <div>
            <p className="font-medium text-slate-800">{s.name}</p>
            <p className="text-xs text-teal-700">{s.day}</p>
            <p className="text-sm text-slate-500">{s.note}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
