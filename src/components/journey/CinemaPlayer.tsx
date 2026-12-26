"use client";
import { useEffect, useRef, useState } from "react";
import type { Slide } from "@/lib/journeySlides";

/**
 * Video on a dark "movie screen"; advances when it ends. A clip shorter than `minMs` (a motion photo is
 * 1–3 seconds) plays again until it has been watched that long, so it doesn't flash past.
 */
export default function CinemaPlayer({ slide, playing, minMs, onEnded }: { slide: Slide; playing: boolean; minMs: number; onEnded: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const watched = useRef(0); // seconds of this clip played so far, across loops
  const [failedId, setFailedId] = useState<string | null>(null);
  const failed = failedId === slide.id;
  useEffect(() => {
    watched.current = 0; // a new clip
  }, [slide.id]);

  const ended = () => {
    const v = ref.current;
    watched.current += v?.duration || 0;
    if (v && watched.current * 1000 < minMs) {
      v.currentTime = 0;
      v.play().catch(() => onEnded());
      return;
    }
    onEnded();
  };

  // A video that can't be played: say so briefly, then move on (instead of an instant black flash).
  useEffect(() => {
    if (!failed || !playing) return;
    const t = setTimeout(onEnded, 2500);
    return () => clearTimeout(t);
  }, [failed, playing, onEnded]);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!playing) return v.pause();
    v.muted = muted;
    // Browsers may block sound without a prior tap; fall back to muted playback.
    v.play().catch(() => {
      v.muted = true;
      setMuted(true);
      v.play().catch(() => {});
    });
  }, [playing, muted, slide.id]);

  return (
    <div className="cinema-in absolute inset-0 z-[25] flex flex-col items-center justify-center bg-black/95 px-0 sm:px-6 sm:pb-24 sm:pt-16">
      <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden sm:rounded-lg sm:shadow-[0_0_90px_rgba(255,255,255,.1)] sm:ring-1 sm:ring-white/15">
        <video
          ref={ref}
          key={slide.id}
          src={slide.url}
          playsInline
          autoPlay
          onEnded={ended}
          onError={() => setFailedId(slide.id)}
          className="h-full w-full bg-black object-contain"
        />
      </div>
      {failed && <p className="absolute text-sm text-white/80">This video couldn&apos;t be played — moving on…</p>}
      {slide.title && <p className="rise mt-2 px-3 text-center text-base font-bold text-white sm:text-xl">{slide.title}</p>}
      {slide.description && <p className="max-w-xl text-center text-xs text-white/75 sm:text-sm">{slide.description}</p>}
      {slide.caption && <p className="rise mt-1 max-w-xl text-center font-serif text-sm italic text-white/85 sm:text-lg">“{slide.caption}”</p>}
      {slide.when && <p className="mt-0.5 text-[11px] text-white/50">🗓 {slide.when}</p>}
      {slide.label && <p className="mt-1 text-xs text-white/50">✔ {slide.label}</p>}
      <button onClick={() => setMuted((m) => !m)} className={`absolute bottom-24 right-3 rounded-full bg-white/15 px-3 py-1.5 text-xs text-white backdrop-blur sm:right-6 ${playing ? "max-sm:hidden" : ""}`}>
        {muted ? "🔇 Sound off" : "🔊 Sound on"}
      </button>
    </div>
  );
}
