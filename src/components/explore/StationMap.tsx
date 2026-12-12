"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { Media, Station } from "@/lib/types";
import { allMedia } from "@/lib/stationMedia";
import { transportOf, type Transport, type TransportMode } from "@/lib/transport";
import { vehicleSvg } from "@/lib/vehicleIcons";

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
const modeBadge = (emoji: string) =>
  L.divIcon({
    className: "",
    html: `<div style="width:24px;height:24px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 1px 4px rgba(0,0,0,.4)">${emoji}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

export type MapMode = "browse" | "mini" | "travel";
/** A point on the journey (a station or one of its activities). */
type MapPt = Loc & { id: string };
export type MapTravel = { from: MapPt; to: MapPt; mode: Transport; key: string };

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

const subPin = (label: string) =>
  L.divIcon({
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

export default function StationMap({
  stations,
  focus,
  onOpenMedia,
  mode = "browse",
  active,
  travel,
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

    const located = stations.filter((s) => s.lat != null && s.lng != null);
    const path = located.map((s) => [s.lat!, s.lng!] as [number, number]);
    for (let i = 1; i < located.length; i++) {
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
    if (zoom >= SUB_ZOOM && mode === "browse") {
      stations.forEach((s) => {
        let prev: LL | null = isLoc(s) ? ll(s) : null;
        s.todos.forEach((t, k) => {
          if (!isLoc(t)) return;
          const p = ll(t);
          if (prev) {
            const m = transportOf(t.transport ?? "walk");
            L.polyline([prev, p], { color: m.color, weight: 3, opacity: 0.85, dashArray: m.dash ?? undefined }).addTo(layer);
          }
          L.marker(p, { icon: subPin(String(k + 1)) }).bindTooltip(esc(t.text)).addTo(layer);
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
    if (!map || mode === "travel") return;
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

  // Animate a vehicle along the leg from one station to the next.
  useEffect(() => {
    const map = mapRef.current;
    const layer = travelLayerRef.current;
    if (!map || !layer || mode !== "travel" || !travel || !isLoc(travel.from) || !isLoc(travel.to)) return;
    const m = transportOf(travel.mode);
    const pts = legPath(ll(travel.from), ll(travel.to), m);
    map.invalidateSize();
    map.fitBounds(L.latLngBounds(pts).pad(0.3), { maxZoom: 16, animate: false });
    const trail = L.polyline([pts[0]], { color: m.color, weight: 7, opacity: 0.95 }).addTo(layer);
    const car = L.marker(pts[0], { icon: vehicle(m), zIndexOffset: 1000, interactive: false }).addTo(layer);
    const p0 = map.latLngToContainerPoint(pts[0]);
    const p1 = map.latLngToContainerPoint(pts[Math.min(4, pts.length - 1)]);
    let heading = (Math.atan2(p1.x - p0.x, -(p1.y - p0.y)) * 180) / Math.PI;
    const total = m.seconds * 1000; // in "normal-speed" milliseconds; elapsed advances `rate` times faster
    const HOLD = 700;
    let elapsed = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      if (playingRef.current) elapsed += (now - last) * rateRef.current;
      last = now;
      const e = ease(Math.min(1, elapsed / total));
      const k = Math.min(pts.length - 1, Math.floor(e * (pts.length - 1)));
      trail.setLatLngs(pts.slice(0, k + 1));
      car.setLatLng(pts[k]);
      // Point the nose along the path (looking a few steps ahead so curves stay smooth).
      const a = map.latLngToContainerPoint(pts[k]);
      const b = map.latLngToContainerPoint(pts[Math.min(k + 4, pts.length - 1)]);
      if (Math.hypot(b.x - a.x, b.y - a.y) > 1.5) {
        const target = (Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI;
        const diff = ((target - heading + 540) % 360) - 180; // shortest turn
        heading += diff * 0.35;
      }
      const el = car.getElement()?.querySelector<HTMLElement>(".veh");
      if (el) el.style.transform = `rotate(${heading.toFixed(1)}deg)`;
      if (elapsed >= total + HOLD) doneRef.current?.();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      layer.clearLayers();
    };
  }, [mode, travel?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fly to the station picked in the list.
  useEffect(() => {
    const map = mapRef.current;
    if (map && focus?.lat != null && focus.lng != null) {
      map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), CARD_ZOOM));
    }
  }, [focus]);

  return <div ref={el} className="h-full w-full" />;
}
