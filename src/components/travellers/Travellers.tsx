"use client";
import { useState } from "react";
import { useTrip } from "@/lib/useTrip";
import { getSupabase } from "@/lib/supabase";
import { DEFAULT_TRIP_SLUG } from "@/lib/currentTrip";
import { copyTravellersFromPhuQuoc } from "@/lib/travellers";
import { useTravellers, type Traveller } from "@/lib/useTravellers";
import TravellerAvatar from "./TravellerAvatar";
import TravellerModal from "./TravellerModal";

export default function Travellers() {
  const { trip, isAdmin } = useTrip();
  const { travellers, loading, reload } = useTravellers(trip?.id);
  const [editing, setEditing] = useState<Traveller | "new" | null>(null);
  const [copying, setCopying] = useState(false);

  if (loading) {
    return (
      <ul className="grid w-full max-w-md grid-cols-3 justify-items-center gap-x-3 gap-y-5 sm:flex sm:max-w-none sm:justify-center sm:gap-8" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <li key={i} className="h-24 w-24 animate-pulse rounded-full bg-white/25 sm:h-36 sm:w-36" />
        ))}
      </ul>
    );
  }

  const nextPosition = (travellers.at(-1)?.position ?? 0) + 1000;
  // A trip without travellers yet: an admin can bring over the Phú Quốc family in one tap.
  const offerCopy = isAdmin && trip && trip.slug !== DEFAULT_TRIP_SLUG && travellers.length === 0;
  return (
    <>
      {offerCopy && (
        <button
          disabled={copying}
          onClick={async () => {
            setCopying(true);
            await copyTravellersFromPhuQuoc(getSupabase()!, trip.id).catch(() => 0);
            await reload();
            setCopying(false);
          }}
          className="rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-amber-950 shadow hover:bg-amber-300 disabled:opacity-60"
        >
          {copying ? "Adding…" : "👨‍👩‍👧‍👦 Add the same travellers as Phú Quốc"}
        </button>
      )}
      <ul className="grid w-full max-w-md grid-cols-3 items-start justify-items-center gap-x-3 gap-y-5 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center sm:gap-x-8 sm:gap-y-6">
        {travellers.map((t) => (
          <TravellerAvatar key={t.id} traveller={t} onEdit={isAdmin ? () => setEditing(t) : undefined} />
        ))}
        {isAdmin && (
          <li className="flex w-full flex-col items-center gap-2 sm:w-40 sm:gap-3">
            <button
              onClick={() => setEditing("new")}
              className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-dashed border-white/70 text-4xl hover:bg-white/10 sm:h-36 sm:w-36"
              aria-label="Add traveller"
            >
              +
            </button>
            <span className="text-base sm:text-xl">Add</span>
          </li>
        )}
      </ul>
      {editing && trip && (
        <TravellerModal
          tripId={trip.id}
          traveller={editing === "new" ? undefined : editing}
          nextPosition={nextPosition}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </>
  );
}
