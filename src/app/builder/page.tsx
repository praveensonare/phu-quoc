"use client";
import Link from "next/link";
import AuthButton from "@/components/AuthButton";
import TripBuilder from "@/components/builder/TripBuilder";
import { useTrip } from "@/lib/useTrip";

export default function BuilderPage() {
  const { trip, isAdmin, ready, user } = useTrip();

  let body: React.ReactNode;
  if (!ready) body = <p className="text-slate-500">Loading…</p>;
  else if (!user) body = <p className="text-slate-600">Please log in as an admin to build the trip.</p>;
  else if (!isAdmin || !trip) body = <p className="text-slate-600">Your account doesn&apos;t have admin rights for this trip.</p>;
  else body = <TripBuilder tripId={trip.id} />;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between gap-2 bg-teal-700 px-4 py-3 text-white sm:px-6">
        <Link href="/" className="shrink-0 text-sm hover:underline">← Home</Link>
        <h1 className="truncate font-semibold">Trip builder</h1>
        <AuthButton />
      </header>
      <div className="mx-auto max-w-2xl px-3 py-6 sm:px-4 sm:py-8">{body}</div>
    </main>
  );
}
