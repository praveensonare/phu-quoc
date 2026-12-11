import type { Slide } from "@/lib/journeySlides";

/** A photo in a gallery frame, drifting slowly (Ken Burns) with a caption card. */
export default function PhotoFrame({ slide }: { slide: Slide }) {
  return (
    <figure key={slide.id} className="frame-in flex max-w-full flex-col items-center px-3">
      {slide.label && (
        <span className="mb-2 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white backdrop-blur sm:text-sm">✔ {slide.label}</span>
      )}
      <div className="bg-white p-1.5 shadow-[0_22px_60px_rgba(0,0,0,.5)] ring-1 ring-black/10 sm:p-3">
        <div className="overflow-hidden bg-slate-300">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.url} alt={slide.caption ?? ""} className="kenburns max-h-[30dvh] max-w-[88vw] object-contain sm:max-h-[48dvh] md:max-w-[min(58vw,720px)]" />
        </div>
      </div>
      {slide.caption && (
        <figcaption className="rise mt-3 max-w-md text-center font-serif text-sm italic text-white drop-shadow-lg sm:text-lg">“{slide.caption}”</figcaption>
      )}
    </figure>
  );
}
