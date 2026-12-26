"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Step } from "@/lib/journeySteps";
import { slidesOf, slidesOfTodo, type Slide } from "@/lib/journeySlides";
import { fmtWindow } from "@/lib/format";
import { transportOf } from "@/lib/transport";
import { stationStyle } from "../stationStyle";
import StationTimes from "../StationTimes";
import PhotoFrame from "./PhotoFrame";
import CinemaPlayer from "./CinemaPlayer";
import DownloadButton from "./DownloadButton";

// How long each kind of slide stays on screen at normal speed: time to take a photo in.
const IMAGE_MS = 3000; // 3 seconds per photo
const NOTE_MS = 9000;
const TITLE_MS = 7000;
// A video shorter than this (like a phone's motion photo, about 1–3 s) loops until it has been on screen this long.
const MIN_VIDEO_MS = 5000;
// If a photo still hasn't loaded after this long, move on anyway rather than stall the journey.
const LOAD_TIMEOUT_MS = 15000;

/** One step of the journey: a station (its media) or one of its activities (sub-station). */
export default function StationScene({
  step, total, playing, rate, onDone, tripTitle,
}: {
  tripTitle: string; // for naming downloaded files
  rate: number; // playback speed multiplier
  step: Step;
  total: number; // number of stations (including Start and Finish)
  playing: boolean;
  onDone: () => void;
}) {
  const { station, todo } = step;
  const index = step.stationIndex;
  const subNo = todo ? station.todos.indexOf(todo) + 1 : 0;
  const slides = useMemo(() => (todo ? slidesOfTodo(todo) : slidesOf(station)), [station, todo]);
  const [i, setI] = useState(0);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  const slide = slides[i];
  // Fetch the next photo, or the start of the next video, while this one shows, so it appears instantly.
  const upNext = slides[i + 1];
  useEffect(() => {
    if (!upNext?.url) return;
    if (upNext.kind === "image") return void (new Image().src = upNext.url);
    if (upNext.kind !== "video") return;
    const v = document.createElement("video");
    v.preload = "auto";
    v.muted = true;
    v.src = upNext.url; // the browser keeps what it fetched; the player reuses it
    v.load();
  }, [upNext]);
  const advance = () => (i < slides.length - 1 ? setI(i + 1) : doneRef.current());

  // A photo counts its time only once it is actually on screen, so a slow connection doesn't flash it past.
  const [loaded, setLoaded] = useState<string | null>(null);
  const waiting = slide?.kind === "image" && loaded !== slide.id;
  useEffect(() => {
    if (!waiting || !slide) return;
    const t = setTimeout(() => setLoaded(slide.id), LOAD_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [waiting, slide]);

  // Timed slides (photos, notes, and the title card when there is no media).
  useEffect(() => {
    if (!playing || slide?.kind === "video" || waiting) return;
    const ms = !slide ? TITLE_MS : slide.kind === "note" ? NOTE_MS : IMAGE_MS;
    const t = setTimeout(() => (i < slides.length - 1 ? setI(i + 1) : doneRef.current()), ms / rate);
    return () => clearTimeout(t);
  }, [playing, i, slide, slides.length, rate, waiting]);

  const st = stationStyle(station, index);
  const how = transportOf(station.transport);
  const cinema = slide?.kind === "video";
  // A stop with no photos of its own shows its card icon big, as a photo (instead of a small picture in an empty stage).
  const iconUrl = todo ? todo.iconUrl : station.iconUrl;
  const iconSlide: Slide | null =
    !slide && iconUrl
      ? { id: `icon-${step.id}`, kind: "image", url: iconUrl, title: todo ? todo.text : station.name, description: todo ? todo.logistics : station.description }
      : null;
  const photoUp = slide?.kind === "image" || slide?.kind === "video" || !!iconSlide;

  return (
    <>
      <div key={step.id} className={`rise absolute inset-x-0 top-0 z-20 max-w-[calc(100%-7.5rem)] p-3 text-white drop-shadow-lg sm:max-w-[60%] sm:p-6 ${photoUp ? "bg-gradient-to-b from-black/60 via-black/30 to-transparent pb-8 sm:max-w-full sm:pb-10 sm:pr-40" : ""} ${playing && photoUp ? "max-sm:hidden" : ""}`}>
        {todo ? (
          <>
            <p className="text-[11px] font-bold tracking-widest opacity-90 sm:text-xs">
              📍 {station.name.toUpperCase()} · ACTIVITY {subNo} OF {station.todos.length}
              <span className="ml-2 rounded-full bg-black/35 px-2 py-0.5 font-medium normal-case tracking-normal">{transportOf(todo.transport ?? "walk").emoji} {transportOf(todo.transport ?? "walk").label}</span>
            </p>
            <div className="mt-1 flex items-center gap-3">
              {todo.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={todo.iconUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-lg ring-2 ring-white/60 sm:h-16 sm:w-16" />
              )}
              <h2 className="text-2xl font-bold leading-tight sm:text-4xl">{todo.text}</h2>
            </div>
            {todo.due_time && <p className="mt-1 text-sm font-semibold opacity-90">🕓 {fmtWindow(todo.due_time, todo.due_end_time)}</p>}
            {todo.logistics && slide && <p className="mt-1 line-clamp-2 hidden text-sm opacity-90 sm:block">{todo.logistics}</p>}
          </>
        ) : (
          <>
            <p className="text-[11px] font-bold tracking-widest opacity-90 sm:text-xs">
              {station.kind === "station" ? `STATION ${index} OF ${total - 2}` : `${st.emoji} ${st.label}`}
              {station.kind !== "start" && <span className="ml-2 rounded-full bg-black/35 px-2 py-0.5 font-medium normal-case tracking-normal">{how.emoji} {how.label}</span>}
            </p>
            <h2 className="mt-1 text-2xl font-bold leading-tight sm:text-4xl">{station.name}</h2>
            {station.description && <p className={`mt-1 line-clamp-2 text-sm opacity-90 sm:text-base ${slide ? "hidden sm:block" : ""}`}>{station.description}</p>}
            <div className="mt-1 hidden text-xs sm:block [&_*]:!text-white/80"><StationTimes station={station} /></div>
          </>
        )}
      </div>

      <div className={`absolute inset-0 z-10 flex items-center justify-center ${slide?.kind === "image" || iconSlide ? "p-1 sm:px-3 sm:pb-24 sm:pt-16" : "pb-24 pt-20 sm:pt-28"}`}>
        {iconSlide && <PhotoFrame slide={iconSlide} captionPhoneOnly />}
        {!slide && !iconSlide && (
          <div key="title" className="frame-in max-w-md rounded-2xl bg-black/30 p-5 text-center text-white backdrop-blur">
            {todo ? (
              <>
                <p className="text-4xl">{transportOf(todo.transport ?? "walk").emoji}</p>
                {todo.due_time && <p className="mt-2 text-base font-semibold">🕓 {fmtWindow(todo.due_time, todo.due_end_time)}</p>}
                <p className="mt-2 text-base opacity-90 sm:text-lg">{todo.logistics ?? "Enjoy the moment"}</p>
              </>
            ) : (
              <>
                {station.iconUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={station.iconUrl} alt="" className="mx-auto mb-3 h-28 rounded-lg object-cover shadow-xl sm:h-40" />
                )}
                <p className="text-lg italic opacity-90">{station.description ?? "Next stop on our journey"}</p>
              </>
            )}
          </div>
        )}
        {slide?.kind === "image" && <PhotoFrame slide={slide} onReady={() => setLoaded(slide.id)} />}
        {slide?.kind === "note" && (
          <blockquote key={slide.id} className="frame-in max-w-md rounded-2xl bg-black/30 p-6 text-center font-serif text-lg italic text-white backdrop-blur sm:text-2xl">
            {slide.label && <p className="mb-2 text-xs not-italic opacity-70">✔ {slide.label}</p>}
            {slide.title && <p className="mb-1 font-sans text-lg font-bold not-italic">{slide.title}</p>}
            “{slide.caption}”
            {slide.when && <p className="mt-2 font-sans text-[11px] not-italic opacity-60">🗓 {slide.when}</p>}
          </blockquote>
        )}
      </div>

      {cinema && slide && <CinemaPlayer slide={slide} playing={playing} minMs={MIN_VIDEO_MS / rate} onEnded={advance} />}

      {/* Paused on one of our own photos or videos: save it to this phone or computer. */}
      {!playing && slide && (slide.kind === "image" || slide.kind === "video") && slide.url && (
        <DownloadButton
          key={slide.id}
          item={slide}
          name={[tripTitle, station.name, todo?.text, slides.filter((x) => x.kind !== "note").indexOf(slide) + 1].filter(Boolean).join(" - ")}
        />
      )}
    </>
  );
}
