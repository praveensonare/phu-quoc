import type { Traveller } from "@/lib/useTravellers";

export default function TravellerAvatar({ traveller, onEdit }: { traveller: Traveller; onEdit?: () => void }) {
  const face = traveller.photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={traveller.photoUrl} alt={traveller.name} className="h-full w-full rounded-full object-cover" />
  ) : (
    <div className="flex h-full w-full items-center justify-center rounded-full bg-white/20 text-4xl backdrop-blur sm:text-5xl">👤</div>
  );
  return (
    <li className="flex w-full flex-col items-center gap-2 sm:w-40 sm:gap-3">
      <div className="relative h-24 w-24 rounded-full border-4 border-white shadow-xl sm:h-36 sm:w-36">
        {face}
        {onEdit && (
          <button
            onClick={onEdit}
            aria-label={`Edit ${traveller.name}`}
            className="absolute -right-2 -bottom-2 flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-base text-amber-950 shadow hover:bg-amber-300"
          >
            ✎
          </button>
        )}
      </div>
      <span className="break-words text-center text-base font-semibold leading-tight drop-shadow sm:text-xl">{traveller.name}</span>
    </li>
  );
}
