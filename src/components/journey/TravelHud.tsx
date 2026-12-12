import { transportOf, type Transport } from "@/lib/transport";

/** Caption over the map while a leg of the journey is animating. */
export default function TravelHud({ fromName, toName, mode }: { fromName: string; toName: string; mode: Transport }) {
  const m = transportOf(mode);
  return (
    <div className="rise pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center p-3 pt-14 sm:p-5 sm:pt-16">
      <div className="max-w-full rounded-2xl bg-black/55 px-4 py-2.5 text-center text-white shadow-xl backdrop-blur">
        <p className="text-sm font-semibold sm:text-lg"><span className="mr-1 text-xl sm:text-2xl">{m.emoji}</span>{m.verb} {toName}</p>
        <p className="truncate text-[11px] opacity-70 sm:text-xs">from {fromName}</p>
      </div>
    </div>
  );
}
