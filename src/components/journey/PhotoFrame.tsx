"use client";
import { useEffect, useRef } from "react";
import type { Slide } from "@/lib/journeySlides";

/** A photo in a gallery frame, drifting slowly (Ken Burns) with a caption card. */
export default function PhotoFrame({
  slide, captionPhoneOnly = false, onReady,
}: {
  slide: Slide;
  captionPhoneOnly?: boolean;
  onReady?: () => void; // the photo is on screen (loaded, or failed to load), so its time can start
}) {
  const img = useRef<HTMLImageElement>(null);
  const readyRef = useRef(onReady);
  useEffect(() => {
    readyRef.current = onReady;
  }, [onReady]);
  // Already in the browser's cache: it may have loaded before React listened.
  useEffect(() => {
    if (img.current?.complete) readyRef.current?.();
  }, [slide.id]);
  return (
    <figure key={slide.id} className="frame-in flex h-full w-full flex-col items-center justify-center gap-2">
      {/* Ambient backdrop: the same photo, enlarged and blurred across the whole stage, blending into the sky */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={slide.url} alt="" aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full scale-125 object-cover opacity-55 blur-3xl saturate-125" />
      {slide.label && (
        <span className="shrink-0 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white backdrop-blur sm:text-sm">✔ {slide.label}</span>
      )}
      <div className="min-h-0 w-full flex-1 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} src={slide.url} alt={slide.caption ?? ""} onLoad={() => onReady?.()} onError={() => onReady?.()} className="kenburns h-full w-full object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,.55)]" />
      </div>
      {(slide.title || slide.description || slide.caption || slide.when) && (
        <figcaption className={`rise max-w-2xl shrink-0 px-3 text-center text-white drop-shadow-lg ${captionPhoneOnly ? "sm:hidden" : ""}`}>
          {slide.title && <span className="block text-base font-bold sm:text-xl">{slide.title}</span>}
          {slide.description && <span className="block text-xs opacity-90 sm:text-sm">{slide.description}</span>}
          {slide.caption && <span className="block font-serif text-sm italic sm:text-base">“{slide.caption}”</span>}
          {slide.when && <span className="mt-0.5 block text-[11px] opacity-70">🗓 {slide.when}</span>}
        </figcaption>
      )}
    </figure>
  );
}
