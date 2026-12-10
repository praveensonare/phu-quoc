import AuthButton from "./AuthButton";
import { trip } from "@/data/trip";

export default function Hero() {
  return (
    <header className="bg-gradient-to-br from-teal-500 via-cyan-600 to-sky-700 text-white">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <span className="font-semibold tracking-wide">🌴 Phu Quoc 2026</span>
        <AuthButton />
      </nav>
      <div className="mx-auto max-w-5xl px-6 pb-24 pt-16 text-center">
        <p className="mb-3 text-sm uppercase tracking-[0.3em] text-teal-100">Welcome, family</p>
        <h1 className="text-4xl font-bold sm:text-6xl">{trip.title}</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-teal-50">{trip.tagline}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm">
          <span className="rounded-full bg-white/15 px-4 py-1.5">📍 {trip.location}</span>
          <span className="rounded-full bg-white/15 px-4 py-1.5">📅 {trip.dates}</span>
          <span className="rounded-full bg-white/15 px-4 py-1.5">👨‍👩‍👧‍👦 {trip.travellers}</span>
        </div>
      </div>
    </header>
  );
}
