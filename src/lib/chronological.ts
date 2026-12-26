import type { Station, Todo } from "./types";

/** "YYYY-MM-DD HH:MM", comparable as text; null when there is no date. */
const key = (date: string | null | undefined, time: string | null | undefined) => (date ? `${date} ${(time ?? "00:00").slice(0, 5)}` : null);

/**
 * Sorts by time, earliest first, keeping the order of items that have no time: an item without one sorts as if
 * it had the time of the item before it, so it stays right after it. Equal times keep their saved order.
 */
function byTime<T>(items: T[], when: (x: T) => string | null): T[] {
  let carry = "";
  const keyed = items.map((x, i) => {
    const k = when(x);
    if (k) carry = k;
    return { x, k: k ?? carry, i };
  });
  return keyed.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i)).map((e) => e.x);
}

/** When an activity happens: its planned date and time (the stop's date if only a time is set), else when it really happened. */
export const todoKey = (t: Todo, s: Pick<Station, "eta_date">) =>
  key(t.due_date ?? (t.due_time ? s.eta_date : null), t.due_time) ?? key(t.actual_date, t.actual_time);

/** When a stop happens: its ETA, else its earliest activity, else when we were really there. */
const stationKey = (s: Station) =>
  key(s.eta_date, s.eta_time) ?? s.todos.map((t) => todoKey(t, s)).filter((k): k is string => !!k).sort()[0] ?? key(s.actual_date, s.actual_time);

/** A trip's stops and each stop's activities in time order. Start stays first and Finish last. */
export function chronological(stations: Station[]): Station[] {
  const withTodos = stations.map((s) => ({ ...s, todos: byTime(s.todos, (t) => todoKey(t, s)) }));
  const start = withTodos.filter((s) => s.kind === "start");
  const finish = withTodos.filter((s) => s.kind === "finish");
  const middle = withTodos.filter((s) => s.kind === "station");
  return [...start, ...byTime(middle, stationKey), ...finish];
}
