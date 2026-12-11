import type { Station, Todo } from "@/lib/types";
import { stationStyle } from "../stationStyle";
import StationIcon from "../StationIcon";
import StationTimes from "../StationTimes";
import TodoList from "../TodoList";
import { allMedia } from "@/lib/stationMedia";

export default function StationList({
  stations,
  selectedId,
  onSelect,
  onOpenTodo,
}: {
  stations: Station[];
  selectedId?: string;
  onSelect: (s: Station) => void;
  onOpenTodo: (s: Station, t: Todo) => void;
}) {
  return (
    <ol className="space-y-2 sm:space-y-3">
      {stations.map((s, i) => {
        const st = stationStyle(s, i);
        const endpoint = s.kind !== "station";
        return (
          <li key={s.id}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSelect(s)}
              onKeyDown={(e) => e.key === "Enter" && onSelect(s)}
              className={`flex w-full cursor-pointer gap-3 rounded-xl p-3 text-left ${st.card} ${selectedId === s.id ? "outline outline-3 outline-offset-2 outline-teal-400" : ""} ${endpoint ? "shadow-md" : "shadow-sm"}`}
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
                <TodoList station={s} onOpen={(t) => onOpenTodo(s, t)} />
                <p className="mt-1 text-xs text-slate-400">
                  {s.lat == null && "no location · "}📎 {allMedia(s).length}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
