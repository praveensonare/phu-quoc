"use client";
import { useMemo } from "react";
import { clamp, hourOf, phaseOf, rand, skyAt, type Weather } from "@/lib/sky";
import { useSmoothed } from "@/lib/useSmoothed";

const r = (n: number) => Math.round(n * 100) / 100; // short numbers keep server and client markup identical

const CLOUDS = Array.from({ length: 7 }, (_, i) => ({
  top: r(6 + rand(i + 1) * 36),
  w: r(90 + rand(i + 9) * 120),
  dur: r(70 + rand(i + 17) * 80),
  delay: r(-rand(i + 25) * 120),
}));
const STARS = Array.from({ length: 60 }, (_, i) => ({
  left: r(rand(i + 3) * 100),
  top: r(rand(i + 41) * 58),
  s: 1 + Math.round(rand(i + 77) * 2),
  delay: r(rand(i + 5) * 4),
}));
const DROPS = Array.from({ length: 70 }, (_, i) => ({
  left: r(rand(i + 7) * 100),
  delay: r(-rand(i + 13) * 2),
  dur: r(0.6 + rand(i + 19) * 0.5),
}));

/** Time-of-day label for the current journey progress. */
export const useTimeOfDay = (progress: number) => phaseOf(hourOf(useSmoothed(progress)));

/** Animated sky: sunrise → day → sunset → night, with sun/moon, stars, clouds, rain and sea. */
export default function AmbientSky({ progress, weather }: { progress: number; weather: Weather }) {
  const h = hourOf(useSmoothed(progress));
  const sky = skyAt(h);

  const sunT = clamp((h - 5.9) / 12.8);
  const sunOpacity = r(clamp(Math.min(h - 5.6, 19 - h) / 0.7));
  const sunX = r(8 + sunT * 84);
  const sunY = r(62 - Math.sin(Math.PI * sunT) * 46);
  const warm = r(1 - Math.sin(Math.PI * sunT)); // 1 at the horizon, 0 overhead
  const moonT = r(clamp((h - 18.4) / 2.4));
  const stars = r(
    (h > 18.8 ? clamp((h - 18.8) / 1.4) : h < 6.4 ? clamp((6.4 - h) / 0.7) * 0.9 : 0) * (weather === "rain" ? 0.3 : 1),
  );
  const cloudOpacity = weather === "clear" ? 0.28 : weather === "cloudy" ? 0.8 : weather === "rain" ? 0.95 : 0.5;
  const cloudBright = r((1 - sky.dark * 0.6) * (weather === "rain" ? 0.7 : 1));

  const sea = useMemo(() => skyAt(h).bottom, [h]);
  const waves = (
    <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="h-5 w-[200%] shrink-0 sm:h-8">
      <path d="M0 20 Q150 0 300 20 T600 20 T900 20 T1200 20 V40 H0Z" fill="rgba(255,255,255,.12)" />
    </svg>
  );

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(to bottom, ${sky.top} 0%, ${sky.mid} 55%, ${sky.bottom} 100%)` }} aria-hidden>
      {/* stars */}
      <div className="absolute inset-0" style={{ opacity: stars }}>
        {STARS.map((s, i) => (
          <i key={i} className="absolute rounded-full bg-white" style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.s, height: s.s, animation: `twinkle 3s ${s.delay}s infinite` }} />
        ))}
      </div>

      {/* sun and moon */}
      <div
        className="absolute rounded-full"
        style={{
          left: `${sunX}%`, top: `${sunY}%`, width: 76, height: 76, transform: "translate(-50%,-50%)", opacity: r(sunOpacity * (weather === "rain" ? 0.35 : 1)),
          background: `radial-gradient(circle, #fff7d6 0%, ${warm > 0.5 ? "#ffb347" : "#ffe27a"} 55%, transparent 72%)`,
          boxShadow: `0 0 ${r(60 + warm * 60)}px ${r(20 + warm * 20)}px rgba(255,${Math.round(190 + (1 - warm) * 50)},110,.5)`,
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          left: `${r(78 - moonT * 30)}%`, top: `${r(58 - moonT * 38)}%`, width: 54, height: 54, opacity: r(clamp(moonT * 2)) * (weather === "rain" ? 0.4 : 1),
          background: "radial-gradient(circle at 35% 35%, #fff 0%, #e8ecf7 55%, #c9d1e8 100%)", boxShadow: "0 0 40px 10px rgba(200,210,255,.35)",
        }}
      />

      {/* clouds */}
      {CLOUDS.map((c, i) => (
        <div
          key={i}
          className="cloud"
          style={{
            top: `${c.top}%`, width: c.w, height: r(c.w * 0.22), opacity: cloudOpacity, filter: `blur(5px) brightness(${cloudBright})`,
            animation: `drift ${c.dur}s linear ${c.delay}s infinite`,
          }}
        />
      ))}

      {/* distant island + sea */}
      <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-[34%] h-12 w-full sm:h-16">
        <path d="M0 120 L0 90 Q120 40 240 78 Q330 30 450 84 Q520 70 600 120Z" fill={`rgba(8,24,34,${r(0.35 + sky.dark * 0.5)})`} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-[34%] overflow-hidden" style={{ background: `linear-gradient(to bottom, color-mix(in srgb, ${sea} 55%, #0b4a6e), color-mix(in srgb, #06304a ${Math.round(60 + sky.dark * 35)}%, #000))` }}>
        <div className="absolute top-0 h-full w-[9%] -translate-x-1/2" style={{ left: `${sunX}%`, opacity: r(sunOpacity * 0.7) }}>
          <div className="h-full w-full" style={{ background: "linear-gradient(to bottom, rgba(255,230,160,.9), transparent)", animation: "shimmer 3s ease-in-out infinite" }} />
        </div>
        <div className="absolute inset-x-0 top-[12%] flex" style={{ animation: "wave 14s linear infinite", width: "200%" }}>{waves}</div>
        <div className="absolute inset-x-0 top-[45%] flex" style={{ animation: "wave 9s linear infinite", width: "200%" }}>{waves}</div>
      </div>

      {/* weather */}
      {weather === "rain" && (
        <div className="absolute inset-0 bg-slate-900/25">
          {DROPS.map((d, i) => (
            <i key={i} className="absolute top-0 h-8 w-px bg-white/45" style={{ left: `${d.left}%`, animation: `rain-fall ${d.dur}s linear ${d.delay}s infinite` }} />
          ))}
        </div>
      )}
      {weather === "fog" && <div className="absolute inset-0 bg-white/25 backdrop-blur-[2px]" />}
      {/* keeps overlaid text readable in any light */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/35" />
    </div>
  );
}

/** Soft time-of-day colour wash laid over the map while travelling. */
export function TimeTint({ progress }: { progress: number }) {
  const sky = skyAt(hourOf(useSmoothed(progress)));
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[21] mix-blend-multiply"
      style={{ opacity: 0.45, background: `linear-gradient(to bottom, ${sky.top}, ${sky.bottom})` }}
    />
  );
}
