"use client";
import { useState } from "react";
import { trip as fallback } from "@/data/trip";
import { useTrip } from "@/lib/useTrip";
import { formatRange } from "@/lib/formatDates";
import EditTripModal from "./EditTripModal";

/** Title + dates from Supabase (static fallback). Admins get an Edit button. */
export default function TripHeading() {
  const { trip, isAdmin, reload } = useTrip();
  const [editing, setEditing] = useState(false);
  const title = trip?.title ?? fallback.title;
  const dates = trip ? formatRange(trip.start_date, trip.end_date) : fallback.dates;

  return (
    <div>
      <h1 className="text-5xl font-bold drop-shadow-lg sm:text-7xl">{title}</h1>
      <p className="mt-4 text-lg drop-shadow sm:text-2xl">{dates}</p>
      {isAdmin && trip && (
        <button onClick={() => setEditing(true)} className="mt-4 rounded-full bg-amber-400 px-4 py-1 text-sm font-medium text-amber-950 hover:bg-amber-300">
          ✎ Edit trip
        </button>
      )}
      {editing && trip && <EditTripModal trip={trip} onClose={() => setEditing(false)} onSaved={reload} />}
    </div>
  );
}
