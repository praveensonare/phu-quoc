"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { places } from "@/data/trip";
import { DEFAULT_TRIP_SLUG, useCurrentTripSlug } from "@/lib/currentTrip";
import { ICON_BUCKET } from "@/lib/media";
import { getSupabase } from "@/lib/supabase";
import { useTrip } from "@/lib/useTrip";

/** "Explore →" for the trip currently picked: opens it and starts its journey. */
export function ExploreButton() {
  const slug = useCurrentTripSlug();
  return (
    <Link
      href={`/explore?trip=${encodeURIComponent(slug)}&play=1`}
      className="rounded-full bg-white px-8 py-3 text-lg font-semibold text-teal-800 shadow-lg transition hover:scale-105"
    >
      Explore →
    </Link>
  );
}

const GRADIENTS = places.map((p) => p.gradient);

/** Blended background: Phú Quốc's place photos, or the picked trip's own card pictures. */
export function TripBackground() {
  const { trip } = useTrip();
  const [pics, setPics] = useState<string[] | null>(null);
  const own = trip && trip.slug !== DEFAULT_TRIP_SLUG ? trip.id : null;
  const tripIcon = trip?.icon_path ?? null; // the trip's own picture leads the blend

  useEffect(() => {
    const sb = getSupabase();
    if (!own || !sb) return;
    let live = true;
    Promise.all([
      sb.from("stations").select("icon_path").eq("trip_id", own).not("icon_path", "is", null).order("position"),
      sb.from("station_todos").select("icon_path").eq("trip_id", own).not("icon_path", "is", null).order("position"),
    ]).then(([a, b]) => {
      const paths = [{ icon_path: tripIcon }, ...(a.data ?? []), ...(b.data ?? [])].flatMap((r) => (r.icon_path ? [r.icon_path as string] : [])).slice(0, 6);
      if (live) setPics(paths.map((p) => sb.storage.from(ICON_BUCKET).getPublicUrl(p).data.publicUrl));
    });
    return () => {
      live = false;
    };
  }, [own, tripIcon]);

  const panels = own
    ? (pics?.length ? pics : [null, null, null]).map((url, i) => ({ key: `${i}`, bg: url ? `url(${url}), ${GRADIENTS[i % GRADIENTS.length]}` : GRADIENTS[i % GRADIENTS.length] }))
    : places.map((p) => ({ key: p.id, bg: `url(/images/places/${p.id}.jpg), ${p.gradient}` }));

  return (
    <div className="absolute inset-0 -z-10 overflow-hidden bg-slate-900" aria-hidden>
      <div className="flex h-[112%] w-full -translate-y-[6%] flex-col md:h-full md:w-[112%] md:-translate-y-0 md:-translate-x-[6%] md:flex-row">
        {panels.map((p) => (
          <div key={p.key} className="place-panel -my-[3%] w-full flex-1 bg-cover bg-center md:-mx-[3%] md:my-0 md:h-full md:w-auto" style={{ backgroundImage: p.bg }} />
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/75" />
    </div>
  );
}
