"use client";
import { useEffect, useRef, useState } from "react";

/** Eases a number toward `target` so sky colours glide instead of jumping. */
export function useSmoothed(target: number, tau = 1.1) {
  const [value, setValue] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const d = target - cur.current;
      if (Math.abs(d) < 0.0005) {
        cur.current = target;
        setValue(target);
        return;
      }
      cur.current += d * (1 - Math.exp(-dt / tau));
      setValue(cur.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, tau]);
  return value;
}
