"use client";
import { useSyncExternalStore } from "react";

/** The trip shown before anyone picks one. */
export const DEFAULT_TRIP_SLUG = "phu-quoc-2026";
const KEY = "trip";

let current: string | null = null;
const listeners = new Set<() => void>();

/** Which trip is open: `?trip=<slug>` in the address wins, then the last one picked on this device. */
function read(): string {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("trip");
    if (fromUrl && fromUrl !== current) {
      current = fromUrl;
      localStorage.setItem(KEY, fromUrl);
    }
    current ??= localStorage.getItem(KEY) || DEFAULT_TRIP_SLUG;
  } catch {
    current ??= DEFAULT_TRIP_SLUG;
  }
  return current;
}

/** Switch every page (home, journey, builder) to another trip; remembered on this device. */
export function setCurrentTrip(slug: string) {
  if (slug === read()) return;
  current = slug;
  try {
    localStorage.setItem(KEY, slug);
    const url = new URL(window.location.href);
    if (url.searchParams.has("trip")) {
      url.searchParams.set("trip", slug);
      window.history.replaceState(null, "", url);
    }
  } catch {}
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The slug of the trip currently open. */
export function useCurrentTripSlug() {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_TRIP_SLUG);
}
