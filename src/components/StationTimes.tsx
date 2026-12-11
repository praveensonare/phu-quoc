import { formatActual, formatEta } from "@/lib/format";
import type { Station } from "@/lib/types";

/** ETA (planned) and Actual (last activity on the card). */
export default function StationTimes({ station }: { station: Station }) {
  const eta = formatEta(station.eta_date, station.eta_time);
  const actual = formatActual(station.last_activity_at);
  if (!eta && !actual) return null;
  return (
    <p className="mt-1 flex flex-wrap gap-x-3 text-xs">
      {eta && <span className="text-slate-600">🗓 ETA <b>{eta}</b></span>}
      {actual && <span className="text-slate-500" title="Updated when details or media change">⏱ Actual {actual}</span>}
    </p>
  );
}
