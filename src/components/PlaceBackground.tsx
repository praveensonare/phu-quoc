import { places } from "@/data/trip";

const fade = "linear-gradient(to right, transparent, black 30%, black 70%, transparent)";

/** Five places blended side by side with soft edges. */
export default function PlaceBackground() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden bg-slate-900" aria-hidden>
      <div className="flex h-full w-[115%] -translate-x-[7%]">
        {places.map((p) => (
          <div
            key={p.id}
            className="-mx-[3%] h-full flex-1 bg-cover bg-center"
            style={{
              backgroundImage: `url(/images/places/${p.id}.jpg), ${p.gradient}`,
              WebkitMaskImage: fade,
              maskImage: fade,
            }}
          />
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-black/70" />
    </div>
  );
}
