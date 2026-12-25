"use client";
import { useState } from "react";
import { setCurrentTrip, useCurrentTripSlug } from "@/lib/currentTrip";
import { useTrips } from "@/lib/useTrip";
import EditTripModal from "./EditTripModal";

/**
 * Pick which trip to show: chips on the home page, a compact menu in page headers.
 * Super admins also get "+ New trip".
 */
export default function TripSwitcher({ variant = "chips" }: { variant?: "chips" | "menu" }) {
  const slug = useCurrentTripSlug();
  const { trips, canCreate, reload } = useTrips();
  const [creating, setCreating] = useState(false);
  const modal = creating && (
    <EditTripModal
      onClose={() => setCreating(false)}
      onSaved={(t) => {
        reload();
        setCurrentTrip(t.slug);
      }}
    />
  );

  if (variant === "menu") {
    if (trips.length < 2) return null;
    return (
      <select
        value={slug}
        onChange={(e) => setCurrentTrip(e.target.value)}
        aria-label="Choose a trip"
        className="min-w-0 max-w-[55vw] truncate rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/25 sm:max-w-xs [&>option]:text-slate-900"
      >
        {trips.map((t) => (
          <option key={t.id} value={t.slug}>{t.title}</option>
        ))}
      </select>
    );
  }

  if (trips.length < 2 && !canCreate) return null;
  return (
    <nav aria-label="Trips" className="flex max-w-full flex-wrap justify-center gap-2">
      {trips.map((t) => (
        <button
          key={t.id}
          onClick={() => setCurrentTrip(t.slug)}
          aria-pressed={t.slug === slug}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold shadow backdrop-blur transition sm:text-base ${
            t.slug === slug ? "bg-white text-teal-800" : "bg-black/30 text-white hover:bg-black/45"
          }`}
        >
          {t.title}
        </button>
      ))}
      {canCreate && (
        <button onClick={() => setCreating(true)} className="rounded-full border-2 border-dashed border-white/70 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/10 sm:text-base">
          ＋ New trip
        </button>
      )}
      {modal}
    </nav>
  );
}
