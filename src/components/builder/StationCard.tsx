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
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        {handle}
        <div className="flex-1">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${b.cls}`}>{b.text}</span>
          <h3 className="mt-2 font-semibold text-slate-800">{station.name}</h3>
          {station.description && <p className="text-sm text-slate-500">{station.description}</p>}
          <p className="mt-1 text-xs text-slate-400">
            {station.lat != null ? `📍 ${station.lat.toFixed(4)}, ${station.lng?.toFixed(4)}` : "📍 no location"} · 📎 {station.media.length}
          </p>
        </div>
        <div className="flex shrink-0 gap-2 text-sm">
          <button onClick={onEdit} className="rounded-lg bg-slate-100 px-3 py-1 hover:bg-slate-200">Edit</button>
          {onDelete && <button onClick={onDelete} className="rounded-lg bg-red-50 px-3 py-1 text-red-600 hover:bg-red-100">Delete</button>}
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
