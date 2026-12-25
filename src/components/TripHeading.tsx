"use client";
import { useState } from "react";
import { trip as fallback } from "@/data/trip";
import { useTrip } from "@/lib/useTrip";
import { DEFAULT_TRIP_SLUG, setCurrentTrip } from "@/lib/currentTrip";
import { formatRange } from "@/lib/formatDates";
import EditTripModal from "./EditTripModal";

/** Title + dates from Supabase (static fallback). Admins get an Edit button. */
export default function TripHeading() {
  const { trip, slug, isAdmin, reload } = useTrip();
  const [editing, setEditing] = useState(false);
  // The built-in Phú Quốc text shows only for that trip (other trips show nothing until they load).
  const fb = slug === DEFAULT_TRIP_SLUG ? fallback : { location: "", title: "", dates: "" };
  const current = trip;
  const location = current ? current.location : fb.location;
  const title = current?.title ?? fb.title;
  const dates = current ? formatRange(current.start_date, current.end_date) : fb.dates;

  return (
    <div>
      {location && <p className="mb-3 text-sm font-medium uppercase tracking-[0.25em] text-white/90 drop-shadow sm:text-base">📍 {location}</p>}
      <h1 className="min-h-[1.2em] text-4xl font-bold drop-shadow-lg min-[400px]:text-5xl sm:text-7xl">{title}</h1>
      <p className="mt-3 min-h-[1.5em] text-base drop-shadow min-[400px]:text-lg sm:mt-4 sm:text-2xl">{dates}</p>
      {isAdmin && current && (
        <button onClick={() => setEditing(true)} className="mt-4 rounded-full bg-amber-400 px-4 py-1 text-sm font-medium text-amber-950 hover:bg-amber-300">
          ✎ Edit trip
        </button>
      )}
      {editing && current && (
        <EditTripModal
          trip={current}
          onClose={() => setEditing(false)}
          onSaved={() => reload()}
          onDeleted={() => setCurrentTrip(DEFAULT_TRIP_SLUG)} // or the earliest trip left, if Phú Quốc itself went
        />
      )}
    </div>
  );
}
