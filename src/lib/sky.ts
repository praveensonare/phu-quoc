export type Weather = "clear" | "cloudy" | "rain" | "fog";

type Key = { h: number; top: string; mid: string; bottom: string; dark: number };
// Hours of an idealised tropical day, sunrise → night.
const KEYS: Key[] = [
  { h: 5.5, top: "#1b1f4b", mid: "#6a4c93", bottom: "#f4a261", dark: 0.7 },
  { h: 7, top: "#5aa9e6", mid: "#a8d8f0", bottom: "#ffd6a5", dark: 0.15 },
  { h: 11, top: "#1e88e5", mid: "#5fb3f0", bottom: "#bfe6ff", dark: 0 },
  { h: 15, top: "#2f80d4", mid: "#78b9ea", bottom: "#ffe3b3", dark: 0 },
  { h: 17.5, top: "#3b4a9c", mid: "#e07a5f", bottom: "#ffb347", dark: 0.15 },
  { h: 18.7, top: "#2b2d6e", mid: "#8a4f9e", bottom: "#f4845f", dark: 0.45 },
  { h: 19.6, top: "#151a45", mid: "#2a2f6b", bottom: "#5b3f8c", dark: 0.8 },
  { h: 20.6, top: "#060b24", mid: "#0b1235", bottom: "#1a2250", dark: 1 },
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `rgb(${[0, 1, 2].map((i) => Math.round(lerp(x[i], y[i], t))).join(",")})`;
};
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Journey progress (0 = first station, 1 = last) → hour of the day. */
export const hourOf = (p: number) => 5.6 + clamp(p) * 14.9;

export function skyAt(h: number) {
  let i = 0;
  while (i < KEYS.length - 2 && h > KEYS[i + 1].h) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = clamp((h - a.h) / (b.h - a.h));
  return {
    top: mix(a.top, b.top, t),
    mid: mix(a.mid, b.mid, t),
    bottom: mix(a.bottom, b.bottom, t),
    dark: Math.round(lerp(a.dark, b.dark, t) * 100) / 100,
  };
}

export function phaseOf(h: number): { label: string; emoji: string } {
  if (h < 6.8) return { label: "Sunrise", emoji: "🌅" };
  if (h < 10.5) return { label: "Morning", emoji: "🌤️" };
  if (h < 14.5) return { label: "Midday", emoji: "☀️" };
  if (h < 17.3) return { label: "Afternoon", emoji: "🌞" };
  if (h < 18.9) return { label: "Sunset", emoji: "🌇" };
  if (h < 19.9) return { label: "Evening", emoji: "🌆" };
  return { label: "Night", emoji: "🌙" };
}

/** Deterministic pseudo-random in [0,1) so server and client render the same sky. */
export const rand = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
