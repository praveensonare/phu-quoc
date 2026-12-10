import type { Station } from "@/lib/types";

const badge = (s: Station, n: number) =>
  s.kind === "start"
    ? { text: "START", cls: "bg-emerald-600" }
    : s.kind === "finish"
      ? { text: "FINISH", cls: "bg-rose-600" }
      : { text: `#${n}`, cls: "bg-teal-600" };

export default function StationCard({
  station,
  index,
  onEdit,
  onDelete,
  handle,
}: {
  station: Station;
  index: number;
  onEdit: () => void;
  onDelete?: () => void;
  handle?: React.ReactNode;
}) {
  const b = badge(station, index);
  return (
    <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-1 items-start gap-2">
        {handle}
        <div className="min-w-0 flex-1">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${b.cls}`}>{b.text}</span>
          <h3 className="mt-2 break-words font-semibold text-slate-800">{station.name}</h3>
          {station.description && <p className="text-sm text-slate-500">{station.description}</p>}
          <p className="mt-1 text-xs text-slate-400">
            {station.lat != null ? `📍 ${station.lat.toFixed(4)}, ${station.lng?.toFixed(4)}` : "📍 no location"} · 📎 {station.media.length}
          </p>
        </div>
        </div>
        <div className="flex shrink-0 gap-2 text-sm">
          <button onClick={onEdit} className="flex-1 rounded-lg bg-slate-100 px-4 py-2 hover:bg-slate-200 sm:flex-none sm:py-1">Edit</button>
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
