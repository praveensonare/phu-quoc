import Link from "next/link";
import { useState } from "react";
import type { Traveller } from "@/lib/useTravellers";
import type { Station } from "@/lib/types";
import { downloadTrip, tripFiles } from "@/lib/download";

const LANTERNS = ["🏮", "✨", "🌺", "🏮", "⭐", "🌴", "✨", "🏮"];

/** Closing scene. */
export default function ThanksScene({
  title, stations, travellers, soFar = false, onReplay, onMap, onClose,
}: {
  title: string;
  stations: Station[]; // the whole trip, for "download all"
  soFar?: boolean; // the trip is still going: this is the journey up to now
  travellers: Traveller[];
  onReplay: () => void;
  onMap: () => void;
  onClose?: () => void; // leave full screen
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-end overflow-hidden px-2 pb-2 text-center text-white drop-shadow-lg sm:px-4 sm:pb-6">
      {LANTERNS.map((l, i) => (
        <span key={i} className="absolute bottom-0 text-2xl opacity-0 sm:text-4xl" style={{ left: `${8 + i * 12}%`, animation: `float-up ${9 + (i % 3) * 2}s ${i * 0.9}s infinite ease-in` }}>{l}</span>
      ))}
      <div className="pointer-events-auto relative z-10 flex w-full max-w-2xl flex-col items-center rounded-3xl bg-black/60 px-4 py-4 shadow-2xl backdrop-blur-md sm:px-8 sm:py-6">
      <h2 className="rise text-4xl font-bold sm:text-6xl">{soFar ? "That's us so far" : "Thank you"}</h2>
      <p className="rise mt-2 max-w-md text-sm sm:text-lg" style={{ animationDelay: ".3s" }}>
        {soFar ? `The rest of our ${title} journey is still ahead — check back soon ✨` : `for joining our ${title} journey ✨`}
      </p>
      {travellers.length > 0 && (
        <ul className="rise mt-4 flex max-w-lg flex-wrap justify-center gap-3" style={{ animationDelay: ".6s" }}>
          {travellers.map((t) => (
            <li key={t.id} className="flex flex-col items-center gap-1 text-xs sm:text-sm">
              {t.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.photoUrl} alt="" className="h-10 w-10 rounded-full border-2 border-white object-cover shadow sm:h-14 sm:w-14" />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/25 sm:h-16 sm:w-16">👤</span>
              )}
              {t.name}
            </li>
          ))}
        </ul>
      )}
      <DownloadAll title={title} stations={stations} />
      <div className="rise relative z-10 mt-5 flex flex-wrap justify-center gap-2 sm:gap-3" style={{ animationDelay: ".9s" }}>
        <button onClick={onReplay} className="rounded-full bg-white px-6 py-2.5 font-semibold text-teal-800 shadow-xl hover:bg-teal-50">↺ Watch again</button>
        <button onClick={onMap} className="rounded-full bg-white/20 px-6 py-2.5 font-semibold backdrop-blur hover:bg-white/30">🗺 Explore the map</button>
        {onClose && <button onClick={onClose} className="rounded-full bg-white/20 px-6 py-2.5 font-semibold backdrop-blur hover:bg-white/30">⤡ Back to itinerary</button>}
        <Link href="/" className="rounded-full bg-white/20 px-6 py-2.5 font-semibold backdrop-blur hover:bg-white/30">🏠 Home</Link>
      </div>
      </div>
    </div>
  );
}

/** Every photo and video of the trip in one ZIP, named in journey order. */
function DownloadAll({ title, stations }: { title: string; stations: Station[] }) {
  const count = tripFiles(stations).length;
  const [state, setState] = useState<{ busy: boolean; text: string }>({ busy: false, text: "" });
  if (!count) return null;
  return (
    <div className="rise mt-4 flex flex-col items-center" style={{ animationDelay: ".75s" }}>
      <button
        disabled={state.busy}
        onClick={async () => {
          setState({ busy: true, text: "Preparing…" });
          try {
            const saved = await downloadTrip(title, stations, (done, total) => setState({ busy: true, text: `Preparing ${done} of ${total}…` }));
            setState({ busy: false, text: saved ? `✓ Saved ${saved} file${saved > 1 ? "s" : ""} as “${title}.zip”` : "" });
          } catch (err) {
            setState({ busy: false, text: (err as Error).message || "Couldn't download. Try again." });
          }
        }}
        className="rounded-full bg-amber-400 px-6 py-2.5 font-semibold text-amber-950 shadow-xl hover:bg-amber-300 disabled:opacity-70"
      >
        {state.busy ? state.text : `⬇ Download all photos & videos (${count})`}
      </button>
      {!state.busy && state.text && <p className="mt-1.5 text-xs text-white/85">{state.text}</p>}
    </div>
  );
}
