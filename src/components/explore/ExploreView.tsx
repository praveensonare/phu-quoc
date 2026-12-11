"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import Link from "next/link";
import { useTrip } from "@/lib/useTrip";
import { useStations } from "@/lib/useStations";
import type { Media, Station, Todo } from "@/lib/types";
import StationList from "./StationList";
import MediaViewer from "./MediaViewer";
import TodoModal from "../TodoModal";

// Leaflet needs the browser, so skip server rendering.
const StationMap = dynamic(() => import("./StationMap"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-slate-500">Loading map…</div>,
});

export default function ExploreView() {
  const { trip, isAdmin } = useTrip();
  const { stations, loading, reload } = useStations(trip?.id);
  const [openTodo, setOpenTodo] = useState<{ stationId: string; todoId: string }>();
  const [focus, setFocus] = useState<Station>();
  const [viewing, setViewing] = useState<{ media: Media; station: Station }>();

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="order-2 min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 md:order-1 md:w-80 md:flex-none">
        {isAdmin && (
          <Link href="/builder" className="mb-3 block rounded-xl bg-amber-400 px-4 py-2.5 text-center text-sm font-semibold text-amber-950 hover:bg-amber-300">
            ✎ Add / reorder stations
          </Link>
        )}
        {loading ? (
          <p className="text-slate-500">Loading stations…</p>
        ) : (
          <StationList
            stations={stations}
            selectedId={focus?.id}
            onSelect={setFocus}
            onOpenTodo={(s: Station, t: Todo) => setOpenTodo({ stationId: s.id, todoId: t.id })}
          />
        )}
      </aside>
      <div className="order-1 h-[45dvh] shrink-0 md:order-2 md:h-auto md:min-h-0 md:flex-1">
        <StationMap stations={stations} focus={focus} onOpenMedia={(media, station) => setViewing({ media, station })} />
      </div>
      {(() => {
        const s = stations.find((x) => x.id === openTodo?.stationId);
        const t = s?.todos.find((x) => x.id === openTodo?.todoId);
        return s && t ? <TodoModal station={s} todo={t} isAdmin={isAdmin} onClose={() => setOpenTodo(undefined)} onChanged={reload} /> : null;
      })()}
      {viewing && <MediaViewer media={viewing.media} title={viewing.station.name} onClose={() => setViewing(undefined)} />}
    </div>
  );
}
