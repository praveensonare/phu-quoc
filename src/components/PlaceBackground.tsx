import { places } from "@/data/trip";

/** Six places blended: stacked on phones, side by side on larger screens. */
export default function PlaceBackground() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden bg-slate-900" aria-hidden>
      <div className="flex h-[112%] w-full -translate-y-[6%] flex-col md:h-full md:w-[112%] md:-translate-y-0 md:-translate-x-[6%] md:flex-row">
        {places.map((p) => (
          <div
            key={p.id}
            className="place-panel -my-[3%] w-full flex-1 bg-cover bg-center md:-mx-[3%] md:my-0 md:h-full md:w-auto"
            style={{ backgroundImage: `url(/images/places/${p.id}.jpg), ${p.gradient}` }}
          />
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/75" />
    </div>
  );
}
