"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { trip as fallback } from "@/data/trip";
import { formatRange } from "@/lib/formatDates";
import { useTrip } from "@/lib/useTrip";
import { DEFAULT_TRIP_SLUG, useCurrentTripSlug } from "@/lib/currentTrip";
import { useStations } from "@/lib/useStations";
import { useTravellers } from "@/lib/useTravellers";
import { useWakeLock } from "@/lib/useWakeLock";
import type { Media, Station, Todo } from "@/lib/types";
import StationList from "./StationList";
import MediaViewer from "./MediaViewer";
import TodoModal from "../TodoModal";
import JourneyStage from "../journey/JourneyStage";
import { useJourney } from "../journey/useJourney";
import type { MapMode } from "./StationMap";

// Leaflet needs the browser, so skip server rendering.
const StationMap = dynamic(() => import("./StationMap"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-slate-500">Loading map…</div>,
});

/** A fresh view per trip, so switching trips starts its journey from the beginning. */
export default function ExploreView() {
  const slug = useCurrentTripSlug();
  return <TripExplore key={slug} slug={slug} />;
}

function TripExplore({ slug }: { slug: string }) {
  const { trip, isAdmin } = useTrip();
  const fb = slug === DEFAULT_TRIP_SLUG ? fallback : { title: "", dates: "", location: "" };
  const { stations, loading, reload } = useStations(trip?.id);
  const { travellers } = useTravellers(trip?.id);
  const journey = useJourney(stations);
  const [full, setFull] = useState(false);
  // While the journey plays, the screen stays on (no dimming or auto-lock); pausing or leaving lets it sleep again.
  useWakeLock(journey.playing && (journey.scene === "station" || journey.scene === "travel"));
  // Starting playback goes full screen; going back to the map (or minimising) returns to the itinerary.
  const j = {
    ...journey,
    begin: (i?: number, todoId?: string) => {
      journey.begin(i, todoId);
      setFull(true);
    },
    showMap: () => {
      journey.showMap();
      setFull(false);
    },
  };
  // Coming from "Explore" on the landing page (?play=1): start the journey straight away, in full screen.
  const autoPlayed = useRef(false);
  const begin = j.begin;
  useEffect(() => {
    if (autoPlayed.current || loading || stations.length === 0) return;
    if (new URLSearchParams(window.location.search).get("play") !== "1") return;
    autoPlayed.current = true;
    window.history.replaceState(null, "", window.location.pathname); // a reload shows the itinerary
    begin(0);
  }, [loading, stations.length, begin]);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full]);
  const [openTodo, setOpenTodo] = useState<{ stationId: string; todoId: string }>();
  const [viewing, setViewing] = useState<{ media: Media; station: Station }>();

  const mapMode: MapMode = j.scene === "map" ? "browse" : j.scene === "thanks" ? "recap" : j.mapTravel ? "travel" : "mini";
  const mapClass =
    mapMode === "browse"
      ? "absolute inset-0 z-0"
      : mapMode === "travel"
        ? "absolute inset-0 z-20"
        : mapMode === "recap"
          ? "absolute inset-0 z-[5]"
        : `absolute right-2 top-14 z-20 h-28 w-28 overflow-hidden rounded-2xl border-2 border-white/80 shadow-2xl pointer-events-none transition-opacity sm:right-3 sm:top-14 sm:h-36 sm:w-48 ${
            j.scene === "station" ? "opacity-100" : "opacity-0"
          } ${j.playing ? "max-sm:hidden" : ""}`;
  const current = j.scene === "map" || j.scene === "intro" || j.scene === "thanks" ? undefined : stations[j.stationIndex];

  return (
    <div className={full ? "fixed inset-0 z-[3000] flex flex-col bg-slate-50 md:flex-row" : "flex min-h-0 flex-1 flex-col md:flex-row"}>
      <aside className={full ? "order-2 hidden min-h-0 overflow-y-auto p-3 sm:p-4 md:order-1 md:block md:w-80 md:flex-none" : "order-2 min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 md:order-1 md:w-80 md:flex-none"}>
        {isAdmin && (
          <Link href="/builder" className="mb-3 block rounded-xl bg-amber-400 px-4 py-2.5 text-center text-sm font-semibold text-amber-950 hover:bg-amber-300">
            ✎ Add / reorder stations
          </Link>
        )}
        {stations.length > 0 && (
          <button
            onClick={() => (j.scene === "map" ? j.begin(0) : setFull(!full))}
            className="mb-3 w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
          >
            {j.scene === "map" ? "▶ Play the journey" : full ? "⤡ Exit full screen" : "⤢ Journey in full screen"}
          </button>
        )}
        {loading ? (
          <p className="text-slate-500">Loading stations…</p>
        ) : (
          <StationList
            stations={stations}
            selectedId={current?.id}
            onSelect={(s: Station) => j.begin(stations.indexOf(s))}
            onOpenTodo={(s: Station, t: Todo) => setOpenTodo({ stationId: s.id, todoId: t.id })}
          />
        )}
      </aside>
      <div
        // Tap or click anywhere on the journey display to pause / resume (buttons, links and fields keep their own action).
        onClick={(e) => {
          const playing = j.scene === "station" || j.scene === "travel";
          if (playing && !(e.target as HTMLElement).closest("button, a, input, select, textarea, label, [role=button]")) j.toggle();
        }}
        className={
          full
            ? "relative min-h-0 flex-1 overflow-hidden bg-slate-900 md:order-2"
            : "relative order-1 h-[58dvh] shrink-0 overflow-hidden bg-slate-900 md:order-2 md:h-auto md:min-h-0 md:flex-1"
        }
      >
        <JourneyStage
          j={j}
          stations={stations}
          travellers={travellers}
          title={trip?.title ?? fb.title}
          dates={trip ? formatRange(trip.start_date, trip.end_date) : fb.dates}
          location={trip?.location ?? fb.location}
          full={full}
          onToggleFull={() => setFull((f) => !f)}
        />
        <div className={mapClass}>
          <StationMap
            stations={stations}
            mode={mapMode}
            active={j.scene === "map" ? undefined : j.focus}
            recap={j.scene === "thanks" ? j.legs : undefined}
            travel={j.mapTravel && j.legFrom && j.legTo && j.legMode ? { from: j.legFrom, to: j.legTo, mode: j.legMode, key: j.legKey } : undefined}
            playing={j.playing}
            rate={j.rate}
            onTravelDone={j.travelDone}
            onOpenMedia={(media, station) => setViewing({ media, station })}
          />
        </div>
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
