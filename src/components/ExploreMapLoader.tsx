"use client";
import dynamic from "next/dynamic";

// Leaflet needs the browser, so skip server rendering.
const ExploreMap = dynamic(() => import("./ExploreMap"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-slate-500">Loading map…</div>,
});

export default function ExploreMapLoader() {
  return <ExploreMap />;
}
