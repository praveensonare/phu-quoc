import type { Slide } from "@/lib/journeySlides";

/** A photo in a gallery frame, drifting slowly (Ken Burns) with a caption card. */
export default function PhotoFrame({ slide }: { slide: Slide }) {
  return (
    <figure key={slide.id} className="frame-in flex h-full w-full flex-col items-center justify-center gap-2">
      {slide.label && (
        <span className="shrink-0 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white backdrop-blur sm:text-sm">✔ {slide.label}</span>
      )}
      <div className="flex min-h-0 w-full flex-1 items-center justify-center">
        <div className="flex max-h-full max-w-full bg-white p-1 shadow-[0_22px_60px_rgba(0,0,0,.5)] ring-1 ring-black/10 sm:p-2.5">
          <div className="flex max-h-full max-w-full overflow-hidden bg-slate-300">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.url} alt={slide.caption ?? ""} className="kenburns max-h-full max-w-full object-contain" />
          </div>
        </div>
      </div>
      {(slide.title || slide.description || slide.caption || slide.when) && (
        <figcaption className="rise max-w-2xl shrink-0 px-3 text-center text-white drop-shadow-lg">
          {slide.title && <span className="block text-base font-bold sm:text-xl">{slide.title}</span>}
          {slide.description && <span className="block text-xs opacity-90 sm:text-sm">{slide.description}</span>}
          {slide.caption && <span className="block font-serif text-sm italic sm:text-base">“{slide.caption}”</span>}
          {slide.when && <span className="mt-0.5 block text-[11px] opacity-70">🗓 {slide.when}</span>}
        </figcaption>
      )}
    </figure>
  );
}
