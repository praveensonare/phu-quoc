import type { Station } from "@/lib/types";

export default function StationList({
  stations,
  selectedId,
  onSelect,
}: {
  stations: Station[];
  selectedId?: string;
  onSelect: (s: Station) => void;
}) {
  return (
    <ol className="space-y-2 sm:space-y-3">
      {stations.map((s, i) => {
        const label = s.kind === "start" ? "S" : s.kind === "finish" ? "F" : String(i);
        const color = s.kind === "start" ? "bg-emerald-600" : s.kind === "finish" ? "bg-rose-600" : "bg-teal-600";
        return (
          <li key={s.id}>
            <button
              onClick={() => onSelect(s)}
              className={`flex w-full gap-3 rounded-xl bg-white p-3 text-left active:bg-slate-50 shadow-sm ring-1 ${selectedId === s.id ? "ring-2 ring-teal-500" : "ring-slate-200"}`}
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${color}`}>{label}</span>
              <div className="min-w-0">
                <p className="font-medium text-slate-800">{s.name}</p>
                {s.description && <p className="text-sm text-slate-500">{s.description}</p>}
                <p className="mt-1 text-xs text-slate-400">
                  {s.lat == null && "no location · "}📎 {s.media.length}
                </p>
              </div>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
