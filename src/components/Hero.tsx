import Link from "next/link";
import AuthButton from "./AuthButton";
import PlaceBackground from "./PlaceBackground";
import Travellers from "./travellers/Travellers";
import TripHeading from "./TripHeading";
import { trip } from "@/data/trip";

export default function Hero() {
  return (
    <header className="relative flex min-h-screen flex-col text-white">
      <PlaceBackground />
      <nav className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <span className="font-semibold tracking-wide">🌴 {trip.location}</span>
        <AuthButton />
      </nav>
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-10 px-6 pb-16 text-center">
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
