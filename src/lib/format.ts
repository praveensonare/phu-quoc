const TZ = "Asia/Ho_Chi_Minh"; // trip time zone

/** ETA is stored as plain local date + time (no time zone). */
export function formatEta(date: string | null, time: string | null) {
  if (!date) return null;
  const d = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return time ? `${d}, ${time.slice(0, 5)}` : d;
}

/** "Actual" = last activity on the card, shown in trip local time. */
export function formatActual(ts: string | null) {
  if (!ts) return null;
  return new Date(ts).toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ,
  });
}
