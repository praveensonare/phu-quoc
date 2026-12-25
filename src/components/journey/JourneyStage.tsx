"use client";
import HomeLink from "../HomeLink";
import { useState } from "react";
import type { Station } from "@/lib/types";
import StationList from "../explore/StationList";
import { useWeather } from "@/lib/useWeather";
import type { Traveller } from "@/lib/useTravellers";
import AmbientSky, { TimeTint } from "./AmbientSky";
import IntroScene from "./IntroScene";
import StationScene from "./StationScene";
import TravelCard from "./TravelCard";
import TravelHud from "./TravelHud";
import ThanksScene from "./ThanksScene";
import JourneyControls from "./JourneyControls";
import type { useJourney } from "./useJourney";

type Journey = ReturnType<typeof useJourney>;

/** Everything layered over the map: sky, the current scene and the controls. The map is a sibling. */
export default function JourneyStage({
  j, stations, travellers, title, dates, location, full, onToggleFull,
}: {
  full: boolean;
  onToggleFull: () => void;
  j: Journey;
  stations: Station[];
  travellers: Traveller[];
  title: string;
  dates: string;
  location: string;
}) {
  const here = stations.find((s) => s.lat != null && s.lng != null);
  const weather = useWeather(here ? { lat: here.lat!, lng: here.lng! } : null);
  const [stops, setStops] = useState(false);
  if (j.scene === "map") return null;
  const inTravel = j.scene === "travel";
  // On phones the buttons stay out of the way while the journey plays; pausing (a tap) brings them back.
  const chrome = !j.playing || j.scene === "intro" || j.scene === "thanks";

  return (
    <>
      <AmbientSky hour={j.hour} weather={weather.kind} />

      {j.scene === "intro" && (
        <IntroScene title={title} dates={dates} location={location} ready={stations.length > 0} onBegin={() => j.begin(0)} onMap={j.showMap} />
      )}
      {j.scene === "station" && j.step && (
        <StationScene key={`${j.step.id}-${j.visit}`} tripTitle={title} step={j.step} total={stations.length} playing={j.playing} rate={j.rate} onDone={j.stepDone} />
      )}
      {inTravel && !j.mapTravel && j.nextStep && <TravelCard key={j.nextStep.id} to={j.nextStep} playing={j.playing} rate={j.rate} onDone={j.travelDone} />}
      {j.mapTravel && j.step && j.nextStep && j.legMode && (
        <>
          <TimeTint hour={j.hour} />
          <TravelHud fromName={j.step.pt.name} toName={j.nextStep.pt.name} mode={j.legMode} />
        </>
      )}
      {!j.playing && (j.scene === "station" || j.scene === "travel") && (
        <div className="pointer-events-none absolute inset-0 z-[28] flex items-center justify-center">
          <span className="rise rounded-full bg-black/55 px-5 py-3 text-base font-semibold text-white shadow-xl backdrop-blur">⏸ Paused · tap the picture to resume</span>
        </div>
      )}
      {j.scene === "thanks" && <ThanksScene title={title} stations={stations} soFar={j.upcoming} travellers={travellers} onReplay={() => j.begin(0)} onMap={j.showMap} onClose={full ? onToggleFull : undefined} />}

      <div className={`absolute right-2 top-2 z-30 gap-2 sm:right-3 sm:top-3 sm:flex ${chrome ? "flex" : "hidden"}`}>
        {full && (
          <HomeLink />
        )}
        {full && (
          <button onClick={() => setStops(true)} aria-label="Show all stops" className="md:hidden rounded-full bg-black/45 px-3 py-2 text-xs font-medium text-white backdrop-blur hover:bg-black/60 sm:text-sm">
            ☰<span className="hidden sm:inline"> Stops</span>
          </button>
        )}
        <button
          onClick={onToggleFull}
          aria-label={full ? "Minimise the journey" : "Full screen"}
          className="rounded-full bg-black/45 px-3 py-2 text-xs font-medium text-white backdrop-blur hover:bg-black/60 sm:text-sm"
        >
          {full ? "⤡" : "⤢"}<span className="hidden sm:inline">{full ? " Minimise" : " Full screen"}</span>
        </button>
      </div>

      {stops && (
        <div
          className="absolute inset-0 z-[40] flex bg-black/50"
          onClick={(e) => {
            e.stopPropagation();
            setStops(false);
          }}
        >
          <div className="h-full w-[88%] max-w-sm overflow-y-auto bg-slate-50 p-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">Jump to a stop</h3>
              <button onClick={() => setStops(false)} aria-label="Close" className="px-2 text-xl text-slate-500">✕</button>
            </div>
            <StationList
              stations={stations}
              selectedId={stations[j.stationIndex]?.id}
              onSelect={(s: Station) => {
                j.begin(stations.indexOf(s));
                setStops(false);
              }}
              onOpenTodo={(s: Station, t) => {
                j.begin(stations.indexOf(s), t.id); // jump straight to that activity
                setStops(false);
              }}
            />
          </div>
        </div>
      )}

      {j.scene !== "intro" && j.scene !== "thanks" && (
        <JourneyControls
          total={j.stationCount} index={j.stationIndex} playing={j.playing} hour={j.hour} weather={weather}
          hideOnPhone={!chrome} speed={j.speed} onSpeed={j.setSpeed} onPrev={j.prev} onToggle={j.toggle} onNext={j.next} onJump={j.begin} onMap={j.showMap}
        />
      )}
    </>
  );
}
