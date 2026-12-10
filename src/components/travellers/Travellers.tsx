"use client";
import { useState } from "react";
import { useTrip } from "@/lib/useTrip";
import { useTravellers, type Traveller } from "@/lib/useTravellers";
import TravellerAvatar from "./TravellerAvatar";
import TravellerModal from "./TravellerModal";

export default function Travellers() {
  const { trip, isAdmin } = useTrip();
  const { travellers, loading, reload } = useTravellers(trip?.id);
  const [editing, setEditing] = useState<Traveller | "new" | null>(null);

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
  return (
    <>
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
