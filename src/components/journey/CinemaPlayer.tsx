"use client";
import { useEffect, useRef, useState } from "react";
import type { Slide } from "@/lib/journeySlides";

/** Video on a dark "movie screen"; advances when it ends. */
export default function CinemaPlayer({ slide, playing, onEnded }: { slide: Slide; playing: boolean; onEnded: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);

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
          onEnded={onEnded}
          onError={onEnded}
          className="h-full w-full bg-black object-contain"
        />
      </div>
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
