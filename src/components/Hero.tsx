import Link from "next/link";
import AuthButton from "./AuthButton";
import PlaceBackground from "./PlaceBackground";
import Travellers from "./travellers/Travellers";
import TripHeading from "./TripHeading";
import { trip } from "@/data/trip";

export default function Hero() {
  return (
    <header className="relative flex min-h-dvh flex-col text-white">
      <PlaceBackground />
      <nav className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6 sm:py-5">
        <span className="truncate text-sm font-semibold tracking-wide sm:text-base">🌴 {trip.location}</span>
        <AuthButton />
      </nav>
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-8 px-4 pb-10 text-center sm:gap-10 sm:px-6 sm:pb-16">
        <TripHeading />
        <Travellers />
        <Link
          href="/explore"
          className="rounded-full bg-white px-8 py-3 text-lg font-semibold text-teal-800 shadow-lg transition hover:scale-105"
        >
          Explore →
        </Link>
      </div>
      <p className="pb-4 text-center text-xs text-white/60">
        Photos from Wikimedia Commons · <Link href="/credits" className="underline">credits</Link>
      </p>
    </header>
  );
}
