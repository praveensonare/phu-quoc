"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { Media, Station } from "@/lib/types";
import { allMedia } from "@/lib/stationMedia";
import { transportOf, type Transport, type TransportMode } from "@/lib/transport";
import { vehicleSvg } from "@/lib/vehicleIcons";
import { isRouted, resample, routeLeg } from "@/lib/route";

type LL = [number, number];
type Loc = { lat: number | null; lng: number | null };
const ll = (s: Loc): LL => [s.lat!, s.lng!];
const isLoc = (s: Loc) => s.lat != null && s.lng != null;

/** Points from a to b; flights curve, everything else is a straight line. */
function legPath(a: LL, b: LL, mode: TransportMode, n = 80): LL[] {
  const mid: LL = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const dx = b[1] - a[1];
  const dy = b[0] - a[0];
  const ctrl: LL = mode.arc ? [mid[0] + dx * 0.22, mid[1] - dy * 0.22] : mid;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * ctrl[0] + t * t * b[0], u * u * a[1] + 2 * u * t * ctrl[1] + t * t * b[1]] as LL;
  });
}
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const VEHICLE = 64;
/** A top-down vehicle whose nose points up; `.veh` is rotated to the heading each frame. */
const vehicle = (m: TransportMode) =>
  L.divIcon({
    className: "",
    html: `<div class="veh ${m.id === "walk" || m.id === "cycle" || m.id === "buggy" ? "veh-bob" : ""}" style="width:${VEHICLE}px;height:${VEHICLE}px;filter:drop-shadow(0 6px 5px rgba(0,0,0,.45));will-change:transform">${vehicleSvg(m.id, m.color)}</div>`,
    iconSize: [VEHICLE, VEHICLE],
    iconAnchor: [VEHICLE / 2, VEHICLE / 2],
  });
/** A left or right footprint, toes pointing up before the rotation. */
const footprint = (heading: number, left: boolean) =>
  L.divIcon({
    className: "",
    html: `<div class="fp" style="transform:rotate(${heading.toFixed(0)}deg) ${left ? "scaleX(-1)" : ""}"><svg viewBox="0 0 16 28" width="16" height="28"><g fill="#334155" stroke="#fff" stroke-width="1.2"><ellipse cx="8" cy="9" rx="5.2" ry="8"/><ellipse cx="8" cy="22" rx="3.6" ry="4.6"/></g></svg></div>`,
    iconSize: [16, 28],
    iconAnchor: [8, 14],
  });
const youDot = () => L.divIcon({ className: "", html: '<div class="you-dot"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });
const startDot = (color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="width:16px;height:16px;border-radius:50%;background:#fff;border:4px solid ${color};box-shadow:0 1px 5px rgba(0,0,0,.4)"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
const destFlag = (name: string, color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-100%)"><div style="white-space:nowrap;max-width:280px;overflow:hidden;text-overflow:ellipsis;background:#fff;color:#0f172a;font:600 12px system-ui;padding:4px 9px;border-radius:999px;border:2px solid ${color};box-shadow:0 2px 8px rgba(0,0,0,.35)">📍 ${esc(name)}</div><div class="dest-ring" style="border-color:${color}"></div></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
const modeBadge = (emoji: string) =>
  L.divIcon({
    className: "",
    html: `<div style="width:24px;height:24px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 1px 4px rgba(0,0,0,.4)">${emoji}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

export type MapMode = "browse" | "mini" | "travel" | "recap";
/** A point on the journey (a station or one of its activities). */
type MapPt = Loc & { id: string; name?: string };
export type MapTravel = { from: MapPt; to: MapPt; mode: Transport; key: string };
export type MapLeg = { key: number; from: MapPt; to: MapPt; mode: Transport }; // one leg of the finished journey

const SUB_ZOOM = 14; // activities show at this zoom and closer
const CARD_ZOOM = 15; // media cards appear at this zoom and closer
const CARD = 56;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const pin = (label: string, color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${color};color:#fff;width:30px;height:30px;border-radius:50%;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 2px 6px rgba(0,0,0,.4)">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

/** An activity's spot: a small numbered dot; the one the journey is at is bigger, amber and named. */
const subPin = (label: string, name = "", here = false) =>
  here
    ? L.divIcon({
        className: "",
        html: `<div style="position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:3px"><div style="background:#f59e0b;color:#fff;width:28px;height:28px;border-radius:50%;border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;box-shadow:0 0 0 4px rgba(245,158,11,.35),0 2px 6px rgba(0,0,0,.45)">${label}</div><div style="white-space:nowrap;max-width:200px;overflow:hidden;text-overflow:ellipsis;background:#fff;color:#92400e;font:600 11px system-ui;padding:2px 7px;border-radius:999px;box-shadow:0 1px 4px rgba(0,0,0,.35)">${esc(name)}</div></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })
    : L.divIcon({
        className: "",
        html: `<div style="background:#fff;color:#0f766e;width:22px;height:22px;border-radius:50%;border:2px solid #0d9488;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;box-shadow:0 1px 4px rgba(0,0,0,.4)">${label}</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

function cardIcon(m: Media, dx: number) {
  const url = esc(m.url ?? "");
  const inner =
    m.kind === "image"
      ? `<img src="${url}" style="width:100%;height:100%;object-fit:cover"/>`
      : `<video src="${url}#t=0.1" preload="metadata" muted style="width:100%;height:100%;object-fit:cover"></video><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:20px;text-shadow:0 0 4px #000">▶</div>`;
  return L.divIcon({
    className: "",
    html: `<div style="position:relative;width:${CARD}px;height:${CARD}px;border-radius:10px;overflow:hidden;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.45);background:#334155;cursor:pointer">${inner}</div>`,
    iconSize: [CARD, CARD],
    iconAnchor: [CARD / 2 - dx, -20], // sits just below the station pin
  });
}

/** Positions along a path measured in screen pixels (for footprints). */
function along(P: L.Point[]) {
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
  const total = cum[cum.length - 1];
  const at = (d: number) => {
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const t = Math.min(1, Math.max(0, (d - cum[i - 1]) / seg));
    const dx = P[i].x - P[i - 1].x;
    const dy = P[i].y - P[i - 1].y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: P[i - 1].x + dx * t, y: P[i - 1].y + dy * t, heading: (Math.atan2(dx, -dy) * 180) / Math.PI, nx: dy / len, ny: -dx / len };
  };
  return { total, at, step: Math.max(16, Math.min(34, total / 14)) };
}

/** A footprint for the n-th step along the path (alternating feet). */
function stepMarker(map: L.Map, a: ReturnType<typeof along>, n: number) {
  const side = n % 2 ? 1 : -1;
  const q = a.at(n * a.step);
  const pos = map.containerPointToLatLng(L.point(q.x + q.nx * 5.5 * side, q.y + q.ny * 5.5 * side));
  return L.marker(pos, { icon: footprint(q.heading, side < 0), interactive: false });
}

/** A leg that was already travelled, kept on the map: footprints for walking, a coloured line for everything else. */
function drawTrace(map: L.Map, layer: L.LayerGroup, leg: { mode: TransportMode; pts: LL[] }) {
  const a = leg.mode.id === "walk" ? along(leg.pts.map((p) => map.latLngToContainerPoint(p))) : null;
  if (a && a.total >= 150) {
    for (let n = 1; n * a.step < a.total; n++) stepMarker(map, a, n).addTo(layer);
  } else if (a) {
    // zoomed far out, footprints would be specks: a dotted line stands in for them
    L.polyline(leg.pts, { color: "#fff", weight: 7, opacity: 0.6, lineCap: "round" }).addTo(layer);
    L.polyline(leg.pts, { color: leg.mode.color, weight: 3.5, opacity: 0.9, dashArray: "1 6", lineCap: "round" }).addTo(layer);
  } else {
    L.polyline(leg.pts, { color: "#fff", weight: 9, opacity: 0.55, lineCap: "round", lineJoin: "round" }).addTo(layer);
    L.polyline(leg.pts, { color: leg.mode.color, weight: 5, opacity: 0.8, lineCap: "round", lineJoin: "round", dashArray: leg.mode.dash ?? undefined }).addTo(layer);
  }
}

export default function StationMap({
  stations,
  focus,
  onOpenMedia,
  mode = "browse",
  active,
  travel,
  recap,
  playing = true,
  rate = 1,
  onTravelDone,
}: {
  stations: Station[];
  focus?: Station;
  onOpenMedia: (m: Media, station: Station) => void;
  mode?: MapMode;
  active?: MapPt | null; // where the journey currently is (mini mode)
  travel?: MapTravel; // leg being animated (travel mode)
  recap?: MapLeg[]; // every leg of the journey (recap mode, shown at the end)
  playing?: boolean;
  rate?: number; // playback speed multiplier
  onTravelDone?: () => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const fitted = useRef(false);
  const openRef = useRef(onOpenMedia);
  const [zoom, setZoom] = useState(10);
  const travelLayerRef = useRef<L.LayerGroup | null>(null);
  const tracesRef = useRef<{ key: number; legs: { key: number; mode: TransportMode; pts: LL[] }[] }>({ key: -2, legs: [] }); // legs travelled so far, kept on the map
  const playingRef = useRef(playing);
  const doneRef = useRef(onTravelDone);
  const rateRef = useRef(rate);
  useEffect(() => {
    playingRef.current = playing;
    doneRef.current = onTravelDone;
    rateRef.current = rate;
  }, [playing, onTravelDone, rate]);

  useEffect(() => {
    openRef.current = onOpenMedia;
  }, [onOpenMedia]);

  // Create / destroy the map (safe under React Strict Mode double-mount).
  useEffect(() => {
    const map = L.map(el.current!, { center: [10.2, 103.96], zoom: 10, scrollWheelZoom: true, zoomControl: false, attributionControl: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    L.control.attribution({ prefix: false }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    travelLayerRef.current = L.layerGroup().addTo(map);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el.current!);
    map.on("zoomend", () => setZoom(map.getZoom()));
    mapRef.current = map;
    fitted.current = false;
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Zoom buttons only when browsing (the mini map and travel view are not for panning).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== "browse") return;
    const z = L.control.zoom().addTo(map);
    return () => {
      z.remove();
    };
  }, [mode]);

  // Draw route, pins and (when zoomed in) media cards.
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (mode === "travel") return; // the leg animation draws its own, uncluttered map

    const located = stations.filter((s) => s.lat != null && s.lng != null);
    const path = located.map((s) => [s.lat!, s.lng!] as [number, number]);
    if (mode === "browse") tracesRef.current.legs.forEach((leg) => drawTrace(map, layer, leg)); // what was travelled stays on the map
    for (let i = 1; mode !== "recap" && i < located.length; i++) {
      const m = transportOf(located[i].transport);
      const pts = legPath(ll(located[i - 1]), ll(located[i]), m);
      L.polyline(pts, { color: m.color, weight: 4, opacity: 0.85, dashArray: m.dash ?? undefined }).addTo(layer);
      L.marker(pts[Math.floor(pts.length / 2)], { icon: modeBadge(m.emoji), interactive: false }).addTo(layer);
    }

    stations.forEach((s, i) => {
      if (s.lat == null || s.lng == null) return;
      const color = s.kind === "start" ? "#059669" : s.kind === "finish" ? "#e11d48" : "#0d9488";
      const label = s.kind === "start" ? "S" : s.kind === "finish" ? "F" : String(i);
      L.marker([s.lat, s.lng], { icon: pin(label, color), zIndexOffset: active?.id === s.id ? 1000 : 0 })
        .bindPopup(
          `${s.iconUrl ? `<img src="${esc(s.iconUrl)}" style="height:72px;border-radius:8px;margin-bottom:6px"/><br/>` : ""}<strong>${esc(s.name)}</strong>${s.description ? `<br/>${esc(s.description)}` : ""}`,
        )
        .addTo(layer);
    });

    // Activities (sub-stations) with a location: small numbered dots joined from the station entry by their transport.
    // Shown while the journey plays (the current one highlighted), on the end-of-trip map, and on the full map when zoomed in.
    if (mode === "mini" || mode === "recap" || zoom >= SUB_ZOOM) {
      stations.forEach((s) => {
        let prev: LL | null = isLoc(s) ? ll(s) : null;
        s.todos.forEach((t, k) => {
          if (!isLoc(t)) return;
          const p = ll(t);
          if (prev) {
            const m = transportOf(t.transport ?? "walk");
            L.polyline([prev, p], { color: m.color, weight: 3, opacity: 0.85, dashArray: m.dash ?? undefined }).addTo(layer);
          }
          const here = mode === "mini" && active?.id === t.id;
          L.marker(p, { icon: subPin(String(k + 1), t.text, here), zIndexOffset: here ? 1500 : 200 })
            .bindPopup(`${t.iconUrl ? `<img src="${esc(t.iconUrl)}" style="height:72px;border-radius:8px;margin-bottom:6px"/><br/>` : ""}<strong>${esc(t.text)}</strong><br/><span style="color:#64748b">${esc(s.name)} · activity ${k + 1}</span>`)
            .addTo(layer);
          prev = p;
        });
      });
    }

    if (zoom >= CARD_ZOOM && mode === "browse") {
      located.forEach((s) => {
        const items = allMedia(s).slice(0, 6);
        items.forEach((m, i) => {
          L.marker([s.lat!, s.lng!], { icon: cardIcon(m, (i - (items.length - 1) / 2) * (CARD + 6)) })
            .on("click", () => openRef.current(m, s))
            .addTo(layer);
        });
      });
    }

    if (!fitted.current && path.length) {
      fitted.current = true;
      if (path.length === 1) map.setView(path[0], 14);
      else map.fitBounds(L.latLngBounds(path).pad(0.15));
    }
  }, [stations, zoom, mode, active?.id]);

  // Camera follows the journey: whole route in browse, the current station in mini mode.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode === "travel" || mode === "recap") return;
    const t = setTimeout(() => {
      map.invalidateSize();
      if (mode === "mini" && active && isLoc(active)) map.setView(ll(active), 14, { animate: false });
      else {
        const pts = stations.filter(isLoc).map(ll);
        if (pts.length > 1) map.fitBounds(L.latLngBounds(pts).pad(0.15), { animate: false });
      }
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, active?.id, stations.length]);

  // Animate one leg of the journey: along real streets for walking / cycling / driving, a straight or curved line otherwise.
  useEffect(() => {
    const map = mapRef.current;
    const layer = travelLayerRef.current;
    if (!map || !layer || mode !== "travel" || !travel || !isLoc(travel.from) || !isLoc(travel.to)) return;
    const m = transportOf(travel.mode);
    const walking = m.id === "walk";
    const a = ll(travel.from);
    const b = ll(travel.to);
    const ctrl = new AbortController();
    let raf = 0;
    let stopped = false;
    map.invalidateSize();
    map.fitBounds(L.latLngBounds(legPath(a, b, m)).pad(0.3), { maxZoom: walking ? 18 : 17, animate: false }); // right away, so the map is never blank

    (async () => {
      const road = isRouted(m.id) ? await routeLeg(a, b, m.id, ctrl.signal) : null;
      if (stopped) return;
      const pts = resample(road ?? legPath(a, b, m), 160);
      map.fitBounds(L.latLngBounds(pts).pad(0.3), { maxZoom: walking ? 18 : 17, animate: false });

      // Earlier legs of this journey stay drawn.
      const k = Number(travel.key);
      if (k <= tracesRef.current.key) tracesRef.current.legs = []; // going back or restarting starts a fresh trail; skipping ahead keeps it
      tracesRef.current.key = k;
      tracesRef.current.legs.forEach((leg) => drawTrace(map, layer, leg));
      let recorded = false;

      // Planned route: soft white casing with a dotted line, start dot and a labelled destination flag.
      L.polyline(pts, { color: "#fff", weight: 11, opacity: 0.8, lineCap: "round", lineJoin: "round" }).addTo(layer);
      L.polyline(pts, { color: m.color, weight: 3, opacity: 0.6, dashArray: "1 9", lineCap: "round" }).addTo(layer);
      L.marker(pts[0], { icon: startDot(m.color), interactive: false }).addTo(layer);
      L.marker(pts[pts.length - 1], { icon: destFlag(travel.to.name ?? "", m.color), interactive: false, zIndexOffset: 500 }).addTo(layer);

      const trail = walking ? null : L.polyline([pts[0]], { color: m.color, weight: 6, opacity: 0.95, lineCap: "round", lineJoin: "round" }).addTo(layer);
      const head = L.marker(pts[0], { icon: walking ? youDot() : vehicle(m), zIndexOffset: 1000, interactive: false }).addTo(layer);

      // Walking leaves alternating footprints, measured along the route in screen pixels.
      const route = along(pts.map((p) => map.latLngToContainerPoint(p)));
      let steps = 0;
      const placeSteps = (travelled: number) => {
        while ((steps + 1) * route.step <= travelled && (steps + 1) * route.step < route.total) stepMarker(map, route, ++steps).addTo(layer);
      };

      const p0 = map.latLngToContainerPoint(pts[0]);
      const p1 = map.latLngToContainerPoint(pts[Math.min(4, pts.length - 1)]);
      let heading = (Math.atan2(p1.x - p0.x, -(p1.y - p0.y)) * 180) / Math.PI;
      const total = m.seconds * 1500; // in "normal-speed" milliseconds (1.5× the vehicle's base time, an unhurried pace); elapsed advances `rate` times faster
      const HOLD = 800;
      let elapsed = 0;
      let last = performance.now();
      const tick = (now: number) => {
        if (playingRef.current) elapsed += (now - last) * rateRef.current;
        last = now;
        const e = ease(Math.min(1, elapsed / total));
        const k = Math.min(pts.length - 1, Math.floor(e * (pts.length - 1)));
        trail?.setLatLngs(pts.slice(0, k + 1));
        head.setLatLng(pts[k]);
        if (walking) placeSteps(e * route.total);
        else {
          // Point the nose along the path (looking a few steps ahead so curves stay smooth).
          const pa = map.latLngToContainerPoint(pts[k]);
          const pb = map.latLngToContainerPoint(pts[Math.min(k + 4, pts.length - 1)]);
          if (Math.hypot(pb.x - pa.x, pb.y - pa.y) > 1.5) {
            const target = (Math.atan2(pb.x - pa.x, -(pb.y - pa.y)) * 180) / Math.PI;
            const diff = ((target - heading + 540) % 360) - 180; // shortest turn
            heading += diff * 0.35;
          }
          const el = head.getElement()?.querySelector<HTMLElement>(".veh");
          if (el) el.style.transform = `rotate(${heading.toFixed(1)}deg)`;
        }
        if (e >= 1 && !recorded) {
          recorded = true;
          tracesRef.current.legs.push({ key: k, mode: m, pts });
        }
        if (elapsed >= total + HOLD) doneRef.current?.();
        else raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    })();

    return () => {
      stopped = true;
      ctrl.abort();
      cancelAnimationFrame(raf);
      layer.clearLayers();
    };
  }, [mode, travel?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // The whole journey's tracks, drawn when it ends: recorded legs as travelled, the rest from their street routes.
  useEffect(() => {
    const map = mapRef.current;
    const layer = travelLayerRef.current;
    if (!map || !layer || mode !== "recap" || !recap?.length) return;
    let stopped = false;
    const ctrl = new AbortController();
    map.invalidateSize();
    // Frame the island trail; the long flights run off the edge of the view instead of shrinking everything.
    const local = recap.filter((l) => l.mode !== "plane");
    const all = (local.length ? local : recap).flatMap((l) => [ll(l.from), ll(l.to)]);
    map.fitBounds(L.latLngBounds(all).pad(0.12), { paddingTopLeft: [10, 60], paddingBottomRight: [10, 330], maxZoom: 16, animate: false });
    (async () => {
      for (const leg of recap) {
        if (stopped) return;
        const m = transportOf(leg.mode);
        const a = ll(leg.from);
        const b = ll(leg.to);
        const done = tracesRef.current.legs.find((t) => t.key === leg.key);
        const pts = done?.pts ?? resample((isRouted(m.id) ? await routeLeg(a, b, m.id, ctrl.signal) : null) ?? legPath(a, b, m), 160);
        if (stopped) return;
        drawTrace(map, layer, { mode: m, pts });
      }
    })();
    return () => {
      stopped = true;
      ctrl.abort();
      layer.clearLayers();
    };
  }, [mode, recap]);

  // Fly to the station picked in the list.
  useEffect(() => {
    const map = mapRef.current;
    if (map && focus?.lat != null && focus.lng != null) {
      map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), CARD_ZOOM));
    }
  }, [focus]);

  return <div ref={el} className="h-full w-full" />;
}
