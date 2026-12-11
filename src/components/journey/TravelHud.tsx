import type { Station } from "@/lib/types";
import { transportOf } from "@/lib/transport";

/** Caption over the map while a leg of the journey is animating. */
export default function TravelHud({ from, to }: { from: Station; to: Station }) {
  const m = transportOf(to.transport);
  return (
    <div className="rise pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center p-3 sm:p-5">
      <div className="max-w-full rounded-2xl bg-black/55 px-4 py-2.5 text-center text-white shadow-xl backdrop-blur">
        <p className="text-sm font-semibold sm:text-lg"><span className="mr-1 text-xl sm:text-2xl">{m.emoji}</span>{m.verb} {to.name}</p>
        <p className="truncate text-[11px] opacity-70 sm:text-xs">from {from.name}</p>
      </div>
    </div>
  );
}
