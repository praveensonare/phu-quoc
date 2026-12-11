import type { Station } from "@/lib/types";
import { stationStyle } from "../stationStyle";
import StationIcon from "../StationIcon";
import StationTimes from "../StationTimes";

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
        const st = stationStyle(s, i);
        const endpoint = s.kind !== "station";
        return (
          <li key={s.id}>
            <button
              onClick={() => onSelect(s)}
              className={`flex w-full gap-3 rounded-xl p-3 text-left ${st.card} ${selectedId === s.id ? "outline outline-3 outline-offset-2 outline-teal-400" : ""} ${endpoint ? "shadow-md" : "shadow-sm"}`}
            >
              {s.iconUrl ? (
                <StationIcon url={s.iconUrl} className="h-16" />
              ) : (
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${st.badge}`}>{st.pin}</span>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wide text-slate-500">
                  {st.emoji} {endpoint ? st.label : `#${i}`}
                </p>
                <p className={`font-semibold ${endpoint ? st.title : "text-slate-800"}`}>{s.name}</p>
                {s.description && <p className="text-sm text-slate-600">{s.description}</p>}
                <StationTimes station={s} />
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
