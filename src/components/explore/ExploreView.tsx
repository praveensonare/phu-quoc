"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTrip } from "@/lib/useTrip";
import { useStations } from "@/lib/useStations";
import type { Media, Station } from "@/lib/types";
import StationList from "./StationList";
import MediaViewer from "./MediaViewer";

// Leaflet needs the browser, so skip server rendering.
const StationMap = dynamic(() => import("./StationMap"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-slate-500">Loading map…</div>,
});

export default function ExploreView() {
  const { trip } = useTrip();
  const { stations, loading } = useStations(trip?.id);
  const [focus, setFocus] = useState<Station>();
  const [viewing, setViewing] = useState<{ media: Media; station: Station }>();

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="max-h-64 overflow-y-auto p-4 md:max-h-none md:w-80">
        {loading ? (
          <p className="text-slate-500">Loading stations…</p>
        ) : (
          <StationList stations={stations} selectedId={focus?.id} onSelect={setFocus} />
        )}
      </aside>
      <div className="min-h-0 flex-1">
        <StationMap stations={stations} focus={focus} onOpenMedia={(media, station) => setViewing({ media, station })} />
      </div>
      {viewing && <MediaViewer media={viewing.media} title={viewing.station.name} onClose={() => setViewing(undefined)} />}
    </div>
  );
}
