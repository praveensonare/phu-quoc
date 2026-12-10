"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import { stops } from "@/data/trip";

const numbered = (n: number) =>
  L.divIcon({
    className: "",
    html: `<div style="background:#0d9488;color:#fff;width:28px;height:28px;border-radius:50%;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 2px 6px rgba(0,0,0,.4)">${n}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

export default function ExploreMap() {
  const path = stops.map((s) => [s.lat, s.lng] as [number, number]);
  return (
    <MapContainer
      bounds={L.latLngBounds(path).pad(0.15)}
      className="h-full w-full"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Polyline positions={path} pathOptions={{ color: "#0d9488", weight: 4, dashArray: "8 8" }} />
      {stops.map((s) => (
        <Marker key={s.id} position={[s.lat, s.lng]} icon={numbered(s.id)}>
          <Popup>
            <strong>{s.name}</strong>
            <br />
            {s.day} · {s.note}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
