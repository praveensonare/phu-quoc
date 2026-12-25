"use client";
import { useEffect, useState } from "react";
import type { Weather } from "./sky";

export type WeatherNow = { kind: Weather; temp: number | null };

// Open-Meteo is free and needs no key. Phú Quốc unless the trip's stops say otherwise.
const PHU_QUOC = { lat: 10.2, lng: 103.96 };
const cache = new Map<string, Promise<WeatherNow>>();

function kindOf(code: number): Weather {
  if (code >= 95 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code === 45 || code === 48) return "fog";
  if (code >= 2) return "cloudy";
  return "clear";
}

/** Current real weather at the trip (rounded to ~10 km); falls back to clear skies if the lookup fails. */
export function useWeather(at?: { lat: number; lng: number } | null): WeatherNow {
  const [w, setW] = useState<WeatherNow>({ kind: "clear", temp: null });
  const lat = Math.round((at?.lat ?? PHU_QUOC.lat) * 10) / 10;
  const lng = Math.round((at?.lng ?? PHU_QUOC.lng) * 10) / 10;
  useEffect(() => {
    const key = `${lat},${lng}`;
    if (!cache.has(key))
      cache.set(key, fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code`)
      .then((r) => r.json())
      .then((j) => ({ kind: kindOf(j.current.weather_code), temp: Math.round(j.current.temperature_2m) }))
      .catch(() => ({ kind: "clear" as Weather, temp: null })));
    let live = true;
    cache.get(key)!.then((v) => live && setW(v));
    return () => {
      live = false;
    };
  }, [lat, lng]);
  return w;
}
