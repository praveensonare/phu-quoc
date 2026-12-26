export type Transport = "plane" | "car" | "cable_car" | "walk" | "train" | "buggy" | "cycle" | "water_taxi" | "bus";

export type TransportMode = {
  id: Transport;
  label: string;
  emoji: string;
  verb: string; // "Flying to …"
  seconds: number; // animation length on the map
  color: string;
  dash: string | null; // Leaflet dashArray
  arc: boolean; // curved path (flights)
};

export const TRANSPORTS: TransportMode[] = [
  { id: "plane", label: "Airplane", emoji: "✈️", verb: "Flying to", seconds: 6, color: "#6366f1", dash: "2 10", arc: true },
  { id: "car", label: "Car", emoji: "🚗", verb: "Driving to", seconds: 4.5, color: "#0d9488", dash: null, arc: false },
  { id: "cable_car", label: "Cable car", emoji: "🚡", verb: "Riding the cable car to", seconds: 5, color: "#f59e0b", dash: "10 6", arc: false },
  { id: "walk", label: "Walk", emoji: "🚶", verb: "Walking to", seconds: 4, color: "#16a34a", dash: "1 9", arc: false },
  { id: "bus", label: "Bus", emoji: "🚌", verb: "Taking the bus to", seconds: 5, color: "#7c3aed", dash: "12 5", arc: false },
  { id: "train", label: "Train", emoji: "🚆", verb: "Taking the train to", seconds: 5, color: "#dc2626", dash: "14 4 2 4", arc: false },
  { id: "buggy", label: "Buggy", emoji: "🛺", verb: "Cruising by buggy to", seconds: 4.5, color: "#ea580c", dash: "6 6", arc: false },
  { id: "water_taxi", label: "Water taxi", emoji: "🚤", verb: "Taking a water taxi to", seconds: 5, color: "#0284c7", dash: "3 7", arc: false },
  { id: "cycle", label: "Cycle", emoji: "🚴", verb: "Cycling to", seconds: 4.5, color: "#0891b2", dash: "4 8", arc: false },
];

export const transportOf = (id: string | null | undefined): TransportMode =>
  TRANSPORTS.find((t) => t.id === id) ?? TRANSPORTS[1];
