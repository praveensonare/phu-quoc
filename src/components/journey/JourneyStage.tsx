"use client";
import type { Station } from "@/lib/types";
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
  j, stations, travellers, title, dates, location,
}: {
  j: Journey;
  stations: Station[];
  travellers: Traveller[];
  title: string;
  dates: string;
  location: string;
}) {
  const weather = useWeather();
  if (j.scene === "map") return null;
  const station = stations[j.index];
  const inTravel = j.scene === "travel";

  return (
    <>
      <AmbientSky progress={j.progress} weather={weather.kind} />

      {j.scene === "intro" && (
        <IntroScene title={title} dates={dates} location={location} ready={stations.length > 0} onBegin={() => j.begin(0)} onMap={j.showMap} />
      )}
      {j.scene === "station" && station && (
        <StationScene key={station.id} station={station} index={j.index} total={stations.length} playing={j.playing} onDone={j.stationDone} />
      )}
      {inTravel && !j.mapTravel && j.to && <TravelCard key={j.to.id} to={j.to} playing={j.playing} onDone={j.travelDone} />}
      {j.mapTravel && j.from && j.to && (
        <>
          <TimeTint progress={j.progress} />
          <TravelHud from={j.from} to={j.to} />
        </>
      )}
      {j.scene === "thanks" && <ThanksScene travellers={travellers} onReplay={() => j.begin(0)} onMap={j.showMap} />}

      {j.scene !== "intro" && j.scene !== "thanks" && (
        <JourneyControls
          total={stations.length} index={Math.min(j.index + (inTravel ? 1 : 0), j.last)} playing={j.playing} progress={j.progress} weather={weather}
          onPrev={j.prev} onToggle={j.toggle} onNext={j.next} onJump={j.begin} onMap={j.showMap}
        />
      )}
    </>
  );
}
