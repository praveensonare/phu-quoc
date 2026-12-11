const TZ = "Asia/Ho_Chi_Minh"; // trip time zone

/** "16:30:00" → "4:30 PM". */
export function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** An activity's time window: "4:30 – 4:45 PM" (or a single time). */
export function fmtWindow(start: string | null, end?: string | null) {
  if (!start) return null;
  if (!end) return fmtTime(start);
  const a = fmtTime(start);
  const b = fmtTime(end);
  return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)} – ${b}` : `${a} – ${b}`;
}

/** "Sat 13 Dec" for grouping a day's activities. */
export const fmtDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** ETA is stored as plain local date + time (no time zone). */
export function formatEta(date: string | null, time: string | null) {
  if (!date) return null;
  const d = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return time ? `${d}, ${fmtTime(time)}` : d;
}

/** "Actual" = last activity on the card, shown in trip local time. */
export function formatActual(ts: string | null) {
  if (!ts) return null;
  return new Date(ts).toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ,
  });
}
