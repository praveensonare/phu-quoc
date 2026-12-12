"use client";
import { useEffect } from "react";
import type { Step } from "@/lib/journeySteps";
import { transportOf } from "@/lib/transport";

/** Shown instead of the map animation when the destination has no location. */
export default function TravelCard({ to, playing, rate, onDone }: { to: Step; playing: boolean; rate: number; onDone: () => void }) {
  const m = transportOf(to.mode);
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(onDone, 3400 / rate);
    return () => clearTimeout(t);
  }, [playing, onDone, rate]);
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center text-white drop-shadow-lg">
      <div className="relative mb-4 h-16 w-[70%] max-w-md border-b-4 border-dashed border-white/60">
        <span className="absolute -top-1 text-5xl" style={{ animation: `travel-slide ${3.4 / rate}s ease-in-out forwards` }}>{m.emoji}</span>
      </div>
      <p className="rise text-xl font-semibold sm:text-3xl">{m.verb} {to.pt.name}</p>
      {to.todo?.logistics && <p className="rise mt-2 line-clamp-3 max-w-md text-sm opacity-85 sm:text-base">{to.todo.logistics}</p>}
    </div>
  );
}
