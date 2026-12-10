"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from "react-leaflet";
import type { Media, Station } from "@/lib/types";

const CARD_ZOOM = 15; // media cards appear at this zoom and closer
const CARD = 56;

const pin = (label: string, color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${color};color:#fff;width:30px;height:30px;border-radius:50%;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 2px 6px rgba(0,0,0,.4)">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

const esc = (u: string) => u.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

function cardIcon(m: Media, dx: number) {
  const inner =
    m.kind === "image"
      ? `<img src="${esc(m.url ?? "")}" style="width:100%;height:100%;object-fit:cover"/>`
      : `<video src="${esc(m.url ?? "")}#t=0.1" preload="metadata" muted style="width:100%;height:100%;object-fit:cover"></video><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:20px;text-shadow:0 0 4px #000">▶</div>`;
  return L.divIcon({
    className: "",
    html: `<div style="position:relative;width:${CARD}px;height:${CARD}px;border-radius:10px;overflow:hidden;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.45);background:#334155;cursor:pointer">${inner}</div>`,
    iconSize: [CARD, CARD],
    iconAnchor: [CARD / 2 - dx, -20], // sits just below the station pin
  });
}

function Watch({ onZoom }: { onZoom: (z: number) => void }) {
  const map = useMapEvents({ zoomend: () => onZoom(map.getZoom()) });
  useEffect(() => onZoom(map.getZoom()), [map, onZoom]);
  return null;
}

function Fit({ points }: { points: [number, number][] }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !points.length) return;
    done.current = true;
    if (points.length === 1) map.setView(points[0], 14);
    else map.fitBounds(L.latLngBounds(points).pad(0.15));
  }, [points, map]);
  return null;
}

function FlyTo({ target }: { target?: Station }) {
  const map = useMap();
  useEffect(() => {
    if (target?.lat != null && target.lng != null) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), CARD_ZOOM));
  }, [target, map]);
  return null;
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
  const [zoom, setZoom] = useState(10);
  const located = stations.filter((s) => s.lat != null && s.lng != null);
  const path = located.map((s) => [s.lat!, s.lng!] as [number, number]);

  return (
    <MapContainer center={[10.2, 103.96]} zoom={10} className="h-full w-full" scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Watch onZoom={setZoom} />
      <Fit points={path} />
      <FlyTo target={focus} />
      {path.length > 1 && <Polyline positions={path} pathOptions={{ color: "#0d9488", weight: 4, dashArray: "8 8" }} />}
      {stations.map((s, i) =>
        s.lat == null || s.lng == null ? null : (
          <Marker
            key={s.id}
            position={[s.lat, s.lng]}
            icon={pin(s.kind === "start" ? "S" : s.kind === "finish" ? "F" : String(i), s.kind === "start" ? "#059669" : s.kind === "finish" ? "#e11d48" : "#0d9488")}
          >
            <Popup>
              <strong>{s.name}</strong>
              {s.description && <><br />{s.description}</>}
            </Popup>
          </Marker>
        ),
      )}
      {zoom >= CARD_ZOOM &&
        located.flatMap((s) => {
          const items = s.media.filter((m) => m.url).slice(0, 6);
          return items.map((m, i) => (
            <Marker
              key={m.id}
              position={[s.lat!, s.lng!]}
              icon={cardIcon(m, (i - (items.length - 1) / 2) * (CARD + 6))}
              eventHandlers={{ click: () => onOpenMedia(m, s) }}
            />
          ));
        })}
    </MapContainer>
  );
}
