import type { Traveller } from "@/lib/useTravellers";

export default function TravellerAvatar({ traveller, onEdit }: { traveller: Traveller; onEdit?: () => void }) {
  const face = traveller.photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={traveller.photoUrl} alt={traveller.name} className="h-full w-full rounded-full object-cover" />
  ) : (
    <div className="flex h-full w-full items-center justify-center rounded-full bg-white/20 text-5xl backdrop-blur">👤</div>
  );
  return (
    <li className="flex w-32 flex-col items-center gap-3 sm:w-40">
      <div className="relative h-28 w-28 rounded-full border-4 border-white shadow-xl sm:h-36 sm:w-36">
        {face}
        {onEdit && (
          <button
            onClick={onEdit}
            aria-label={`Edit ${traveller.name}`}
            className="absolute -right-1 -bottom-1 flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-base text-amber-950 shadow hover:bg-amber-300"
          >
            ✎
          </button>
        )}
      </div>
      <span className="text-center text-lg font-semibold drop-shadow sm:text-xl">{traveller.name}</span>
    </li>
  );
}
