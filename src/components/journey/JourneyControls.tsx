import { phaseOf, type Weather } from "@/lib/sky";
import type { WeatherNow } from "@/lib/useWeather";
import { useSmoothed } from "@/lib/useSmoothed";
import { SPEEDS } from "./useJourney";

const W: Record<Weather, string> = { clear: "☀️", cloudy: "⛅", rain: "🌧️", fog: "🌫️" };

/** Bottom bar: prev / play-pause / next, station dots, time of day and weather. */
export default function JourneyControls({
  total, index, playing, hideOnPhone = false, hour, weather, speed, onSpeed, onPrev, onToggle, onNext, onJump, onMap,
}: {
  total: number;
  hideOnPhone?: boolean; // phones: hidden while playing, shown when paused
  index: number;
  playing: boolean;
  hour: number;
  weather: WeatherNow;
  speed: number;
  onSpeed: (i: number) => void;
  onPrev: () => void;
  onToggle: () => void;
  onNext: () => void;
  onJump: (i: number) => void;
  onMap: () => void;
}) {
  const phase = phaseOf(useSmoothed(hour));
  const btn = "flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-lg text-white backdrop-blur hover:bg-white/35 sm:h-12 sm:w-12";
  return (
    <div className={`absolute inset-x-0 bottom-0 z-30 ${hideOnPhone ? "max-sm:hidden" : ""} bg-gradient-to-t from-black/55 to-transparent px-3 pb-3 pt-8 sm:px-6 sm:pb-5`}>
      <div className="relative mb-2 flex justify-center gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <button key={i} onClick={() => onJump(i)} aria-label={`Go to stop ${i + 1}`} className="p-1">
            <span className={`block h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : i < index ? "w-2 bg-white/80" : "w-2 bg-white/35"}`} />
          </button>
        ))}
        <button onClick={onMap} aria-label="Back to the map" className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full bg-black/35 px-3 py-1.5 text-xs text-white backdrop-blur sm:text-sm">
          🗺<span className="hidden sm:inline"> Map</span>
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 text-white">
        <span className="min-w-0 truncate rounded-full bg-black/35 px-3 py-1.5 text-xs backdrop-blur sm:text-sm">
          {phase.emoji}<span className="hidden sm:inline"> {phase.label}</span> · {W[weather.kind]}{weather.temp != null && <span className="hidden sm:inline"> {weather.temp}°C</span>}
        </span>
        <span className="flex items-center gap-2">
          <button onClick={onPrev} aria-label="Previous stop" className={btn}>⏮</button>
          <button onClick={onToggle} aria-label={playing ? "Pause" : "Play"} className={`${btn} !bg-white !text-teal-800`}>{playing ? "⏸" : "▶"}</button>
          <button onClick={onNext} aria-label="Next stop" className={btn}>⏭</button>
        </span>
        <span role="group" aria-label="Playback speed" className="flex overflow-hidden rounded-full bg-black/35 text-xs backdrop-blur sm:text-sm">
          {SPEEDS.map((sp, i) => (
            <button
              key={sp.label}
              onClick={() => onSpeed(i)}
              aria-pressed={speed === i}
              className={`px-2 py-1.5 sm:px-3 ${speed === i ? "bg-white font-bold text-teal-800" : "text-white hover:bg-white/20"}`}
            >
              {sp.label}
            </button>
          ))}
        </span>
      </div>
    </div>
  );
}
