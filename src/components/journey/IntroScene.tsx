import Link from "next/link";

/** Opening card: sunrise over the title, with a Begin button. */
export default function IntroScene({
  title, dates, location, ready, onBegin, onMap,
}: {
  title: string;
  dates: string;
  location: string;
  ready: boolean;
  onBegin: () => void;
  onMap: () => void;
}) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center text-white drop-shadow-lg">
      <Link href="/" className="absolute left-3 top-3 z-30 rounded-full bg-black/35 px-3 py-1.5 text-xs backdrop-blur sm:text-sm">← Home</Link>
      <p className="rise text-xs font-semibold tracking-[0.3em] sm:text-sm">📍 {location.toUpperCase()}</p>
      <h2 className="rise mt-2 text-4xl font-bold sm:text-6xl" style={{ animationDelay: ".15s" }}>{title}</h2>
      <p className="rise mt-2 text-base sm:text-xl" style={{ animationDelay: ".3s" }}>{dates}</p>
      <button
        onClick={onBegin}
        disabled={!ready}
        className="rise mt-8 rounded-full bg-white px-8 py-3 text-base font-semibold text-teal-800 shadow-2xl hover:bg-teal-50 disabled:opacity-60 sm:text-lg"
        style={{ animationDelay: ".5s" }}
      >
        {ready ? "▶ Begin the journey" : "Loading…"}
      </button>
      <button onClick={onMap} className="rise mt-3 text-sm underline decoration-white/50 underline-offset-4 opacity-90" style={{ animationDelay: ".6s" }}>
        or explore the map
      </button>
    </div>
  );
}
