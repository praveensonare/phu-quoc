import type { Station, Todo } from "@/lib/types";
import { stationStyle } from "../stationStyle";
import StationIcon from "../StationIcon";
import StationTimes from "../StationTimes";
import TodoList from "../TodoList";
import { allMedia } from "@/lib/stationMedia";

export default function StationCard({
  station,
  index,
  onEdit,
  onDelete,
  onUpload,
  handle,
  onOpenTodo,
}: {
  station: Station;
  index: number;
  onEdit: () => void;
  onDelete?: () => void;
  onUpload?: () => void;
  handle?: React.ReactNode;
  onOpenTodo: (todo: Todo) => void;
}) {
  const st = stationStyle(station, index);
  const endpoint = station.kind !== "station";
  return (
    <div className={`rounded-2xl p-3 shadow-sm sm:p-4 ${st.card} ${endpoint ? "shadow-md" : ""}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-1 items-start gap-2">
          {handle}
          <StationIcon url={station.iconUrl} />
          <div className="min-w-0 flex-1">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${st.badge}`}>
              {st.emoji} {st.label}
            </span>
            <h3 className={`mt-2 break-words font-semibold ${st.title}`}>{station.name}</h3>
            {station.description && <p className="text-sm text-slate-600">{station.description}</p>}
            <StationTimes station={station} />
            <TodoList station={station} onOpen={onOpenTodo} />
            <p className="mt-1 text-xs text-slate-400">
              {station.lat != null ? `📍 ${station.lat.toFixed(4)}, ${station.lng?.toFixed(4)}` : "📍 no location"} · 📎 {allMedia(station).length}
            </p>
            {station.icon_credit && (
              <p className="mt-0.5 text-[10px] text-slate-400">
                📷 <a href={station.icon_credit.source} target="_blank" rel="noreferrer" className="underline">{station.icon_credit.author}</a>, {station.icon_credit.license}
              </p>
            )}
            {station.todos.filter((t) => t.icon_credit).map((t) => (
              <p key={t.id} className="mt-0.5 text-[10px] text-slate-400">
                📷 {t.text}: <a href={t.icon_credit!.source} target="_blank" rel="noreferrer" className="underline">{t.icon_credit!.author}</a>, {t.icon_credit!.license}
              </p>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 gap-2 text-sm">
          {onUpload && <button onClick={onUpload} className="flex-1 rounded-lg bg-teal-600 px-4 py-2 text-white hover:bg-teal-700 sm:flex-none sm:py-1">⬆ Upload</button>}
          <button onClick={onEdit} className="flex-1 rounded-lg bg-white/80 px-4 py-2 ring-1 ring-slate-200 hover:bg-white sm:flex-none sm:py-1">Edit</button>
          {onDelete && <button onClick={onDelete} className="flex-1 rounded-lg bg-red-50 px-4 py-2 text-red-600 hover:bg-red-100 sm:flex-none sm:py-1">Delete</button>}
        </div>
      </div>
      {station.media.some((m) => m.kind === "image" && m.url) && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {station.media.filter((m) => m.kind === "image" && m.url).slice(0, 6).map((m) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={m.id} src={m.url} alt="" className="h-14 w-14 rounded-lg object-cover" />
          ))}
        </div>
      )}
    </div>
  );
}
