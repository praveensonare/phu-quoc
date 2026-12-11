import type { Station } from "@/lib/types";

/** Start and Finish look clearly different from ordinary stations. */
export function stationStyle(s: Station, n: number) {
  if (s.kind === "start")
    return {
      label: "START", emoji: "🚩", pin: "S",
      card: "bg-gradient-to-br from-emerald-100 to-emerald-50 ring-2 ring-emerald-500",
      badge: "bg-emerald-600", title: "text-emerald-900 text-lg",
    };
  if (s.kind === "finish")
    return {
      label: "FINISH", emoji: "🏁", pin: "F",
      card: "bg-gradient-to-br from-rose-100 to-rose-50 ring-2 ring-rose-500",
      badge: "bg-rose-600", title: "text-rose-900 text-lg",
    };
  return { label: `STATION ${n}`, emoji: "", pin: String(n), card: "bg-white ring-1 ring-slate-200", badge: "bg-teal-600", title: "text-slate-800" };
}
