"use client";
import { useEffect, useState } from "react";
import type { Weather } from "./sky";

export type WeatherNow = { kind: Weather; temp: number | null };

// Phú Quốc (Open-Meteo is free and needs no key).
const URL = "https://api.open-meteo.com/v1/forecast?latitude=10.2&longitude=103.96&current=temperature_2m,weather_code";
let cached: Promise<WeatherNow> | null = null;

function kindOf(code: number): Weather {
  if (code >= 95 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code === 45 || code === 48) return "fog";
  if (code >= 2) return "cloudy";
  return "clear";
}

/** Current real weather in Phú Quốc; falls back to clear skies if the lookup fails. */
export function useWeather(): WeatherNow {
  const [w, setW] = useState<WeatherNow>({ kind: "clear", temp: null });
  useEffect(() => {
    cached ??= fetch(URL)
      .then((r) => r.json())
      .then((j) => ({ kind: kindOf(j.current.weather_code), temp: Math.round(j.current.temperature_2m) }))
      .catch(() => ({ kind: "clear" as Weather, temp: null }));
    let live = true;
    cached.then((v) => live && setW(v));
    return () => {
      live = false;
    };
  }, []);
  return w;
}
