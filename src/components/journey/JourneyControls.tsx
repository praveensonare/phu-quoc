import { phaseOf, hourOf, type Weather } from "@/lib/sky";
import type { WeatherNow } from "@/lib/useWeather";
import { useSmoothed } from "@/lib/useSmoothed";

const W: Record<Weather, string> = { clear: "☀️", cloudy: "⛅", rain: "🌧️", fog: "🌫️" };

/** Bottom bar: prev / play-pause / next, station dots, time of day and weather. */
export default function JourneyControls({
  total, index, playing, progress, weather, onPrev, onToggle, onNext, onJump, onMap,
}: {
  total: number;
  index: number;
  playing: boolean;
  progress: number;
  weather: WeatherNow;
  onPrev: () => void;
  onToggle: () => void;
  onNext: () => void;
  onJump: (i: number) => void;
  onMap: () => void;
}) {
  const phase = phaseOf(hourOf(useSmoothed(progress)));
  const btn = "flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-lg text-white backdrop-blur hover:bg-white/35 sm:h-12 sm:w-12";
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/55 to-transparent px-3 pb-3 pt-8 sm:px-6 sm:pb-5">
      <div className="mb-2 flex justify-center gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <button key={i} onClick={() => onJump(i)} aria-label={`Go to stop ${i + 1}`} className="p-1">
            <span className={`block h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : i < index ? "w-2 bg-white/80" : "w-2 bg-white/35"}`} />
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 text-white">
        <span className="min-w-0 truncate rounded-full bg-black/35 px-3 py-1.5 text-xs backdrop-blur sm:text-sm">
          {phase.emoji} {phase.label} · {W[weather.kind]}{weather.temp != null && <span className="hidden sm:inline"> {weather.temp}°C</span>}
        </span>
        <span className="flex items-center gap-2">
          <button onClick={onPrev} aria-label="Previous stop" className={btn}>⏮</button>
          <button onClick={onToggle} aria-label={playing ? "Pause" : "Play"} className={`${btn} !bg-white !text-teal-800`}>{playing ? "⏸" : "▶"}</button>
          <button onClick={onNext} aria-label="Next stop" className={btn}>⏭</button>
        </span>
        <button onClick={onMap} aria-label="Back to the map" className="shrink-0 rounded-full bg-black/35 px-3 py-1.5 text-xs backdrop-blur sm:text-sm">🗺<span className="hidden sm:inline"> Map</span></button>
      </div>
    </div>
  );
}
