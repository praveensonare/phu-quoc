"use client";
import { setCurrentTrip, useCurrentTripSlug } from "@/lib/currentTrip";
import { useTrips } from "@/lib/useTrip";

/** A compact trip menu for page headers (the home page shows a card per trip instead). */
export default function TripSwitcher() {
  const slug = useCurrentTripSlug();
  const { trips } = useTrips();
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
