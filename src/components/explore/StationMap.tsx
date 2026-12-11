"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { Media, Station } from "@/lib/types";
import { allMedia } from "@/lib/stationMedia";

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
}: {
  stations: Station[];
  focus?: Station;
  onOpenMedia: (m: Media, station: Station) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const fitted = useRef(false);
  const openRef = useRef(onOpenMedia);
  const [zoom, setZoom] = useState(10);

  useEffect(() => {
    openRef.current = onOpenMedia;
  }, [onOpenMedia]);

  // Create / destroy the map (safe under React Strict Mode double-mount).
  useEffect(() => {
    const map = L.map(el.current!, { center: [10.2, 103.96], zoom: 10, scrollWheelZoom: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    map.on("zoomend", () => setZoom(map.getZoom()));
    mapRef.current = map;
    fitted.current = false;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Draw route, pins and (when zoomed in) media cards.
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const located = stations.filter((s) => s.lat != null && s.lng != null);
    const path = located.map((s) => [s.lat!, s.lng!] as [number, number]);
    if (path.length > 1) L.polyline(path, { color: "#0d9488", weight: 4, dashArray: "8 8" }).addTo(layer);

    stations.forEach((s, i) => {
      if (s.lat == null || s.lng == null) return;
      const color = s.kind === "start" ? "#059669" : s.kind === "finish" ? "#e11d48" : "#0d9488";
      const label = s.kind === "start" ? "S" : s.kind === "finish" ? "F" : String(i);
      L.marker([s.lat, s.lng], { icon: pin(label, color) })
        .bindPopup(
          `${s.iconUrl ? `<img src="${esc(s.iconUrl)}" style="height:72px;border-radius:8px;margin-bottom:6px"/><br/>` : ""}<strong>${esc(s.name)}</strong>${s.description ? `<br/>${esc(s.description)}` : ""}`,
        )
        .addTo(layer);
    });

    if (zoom >= CARD_ZOOM) {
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
  }, [stations, zoom]);

  // Fly to the station picked in the list.
  useEffect(() => {
    const map = mapRef.current;
    if (map && focus?.lat != null && focus.lng != null) {
      map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), CARD_ZOOM));
    }
  }, [focus]);

  return <div ref={el} className="h-full w-full" />;
}
