"use client";
import { useEffect } from "react";

/**
 * Keeps the screen from dimming or locking while `active` is true (Screen Wake Lock API).
 * The browser drops the lock whenever the page is hidden, so it is taken again on return.
 * Browsers without the API simply keep their normal screen timeout.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    const acquire = async () => {
      if (done || document.visibilityState !== "visible" || (lock && !lock.released)) return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (done) void l.release();
        else lock = l;
      } catch {
        // Refused (e.g. battery saver): carry on with the normal timeout.
      }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", acquire);
      if (lock && !lock.released) void lock.release();
    };
  }, [active]);
}
