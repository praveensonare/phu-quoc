import { formatEta } from "@/lib/format";
import type { Station } from "@/lib/types";

/** ETA (planned) and Actual (when we were really there). */
export default function StationTimes({ station }: { station: Station }) {
  const eta = formatEta(station.eta_date, station.eta_time);
  const actual = formatEta(station.actual_date, station.actual_time);
  if (!eta && !actual) return null;
  return (
    <p className="mt-1 flex flex-wrap gap-x-3 text-xs">
      {eta && <span className="text-slate-600">🗓 ETA <b>{eta}</b></span>}
      {actual && <span className="text-slate-500" title="From the device clock with the first photo, or set by hand">⏱ Actual <b>{actual}</b></span>}
    </p>
  );
}
