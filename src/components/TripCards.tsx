"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DEFAULT_TRIP_SLUG, setCurrentTrip, useCurrentTripSlug } from "@/lib/currentTrip";
import { ICON_BUCKET } from "@/lib/media";
import { getSupabase } from "@/lib/supabase";
import { tripsChanged, useTrips, type Trip } from "@/lib/useTrip";
import EditTripModal from "./EditTripModal";
import { copyTravellersFromPhuQuoc } from "@/lib/travellers";
import { tripIconUrl } from "@/lib/tripAdmin";

/** The trips planned besides Phú Quốc (same as migrations 0012 and 0013); a super admin can add any that are missing. */
const PLANNED = [
  { slug: "christmas-eve-2026", title: "Christmas Eve", location: "Singapore", start_date: "2026-12-24", end_date: "2026-12-24" },
  { slug: "buddha-relic-temple", title: "Buddha Relic Temple", location: "Singapore", start_date: "2026-12-25", end_date: "2026-12-25" },
  { slug: "merlion-raffles-place", title: "Merlion and Raffles Place", location: "Singapore", start_date: "2026-12-25", end_date: "2026-12-25" },
  { slug: "vivo-city", title: "Vivo City", location: "Singapore", start_date: "2026-12-25", end_date: "2026-12-25" },
];

async function addPlanned(missing: typeof PLANNED) {
  const sb = getSupabase()!;
  const { data: added, error } = await sb.from("trips").insert(missing).select("id");
  if (error) throw error;
  // Everyone keeps their Phú Quốc role (admins stay admins) on the new trips.
  const { data: pq } = await sb.from("trips").select("id").eq("slug", DEFAULT_TRIP_SLUG).maybeSingle();
  const { data: roles } = pq ? await sb.from("user_roles").select("user_id, role").eq("trip_id", pq.id) : { data: [] };
  const rows = (added ?? []).flatMap((t) => (roles ?? []).map((r) => ({ user_id: r.user_id, trip_id: t.id, role: r.role })));
  if (rows.length) await sb.from("user_roles").upsert(rows, { onConflict: "user_id,trip_id", ignoreDuplicates: true });
  // The same family on every trip.
  for (const t of added ?? []) await copyTravellersFromPhuQuoc(sb, t.id);
}

/** A cover picture per trip: Phú Quốc's place photo, else the trip's first card picture. */
function useCovers(trips: Trip[]) {
  const [covers, setCovers] = useState<Record<string, string>>({});
  const ids = trips.map((t) => t.id).join(",");
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !ids) return;
    let live = true;
    Promise.all([
      sb.from("stations").select("trip_id, icon_path").in("trip_id", ids.split(",")).not("icon_path", "is", null).order("position"),
      sb.from("station_todos").select("trip_id, icon_path").in("trip_id", ids.split(",")).not("icon_path", "is", null).order("position"),
    ]).then(([a, b]) => {
      const out: Record<string, string> = {};
      for (const r of [...(a.data ?? []), ...(b.data ?? [])])
        if (r.icon_path && !out[r.trip_id]) out[r.trip_id] = sb.storage.from(ICON_BUCKET).getPublicUrl(r.icon_path).data.publicUrl;
      if (live) setCovers(out);
    });
    return () => {
      live = false;
    };
  }, [ids]);
  return covers;
}

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const when = (t: Trip) => (t.start_date === t.end_date ? day(t.start_date) : `${day(t.start_date)} – ${day(t.end_date)}`);

const GRADIENTS = ["linear-gradient(160deg,#fb923c,#e11d48)", "linear-gradient(160deg,#16a34a,#dc2626)", "linear-gradient(160deg,#f59e0b,#b45309)", "linear-gradient(160deg,#0ea5e9,#6366f1)"];

/** A card for every trip on the home page: tap to show it here, ▶ to play its journey. */
export default function TripCards() {
  const slug = useCurrentTripSlug();
  const { trips, canCreate } = useTrips();
  const covers = useCovers(trips);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const missing = PLANNED.filter((p) => !trips.some((t) => t.slug === p.slug));
  if (!trips.length) return null;

  const card = "relative flex w-40 shrink-0 snap-start flex-col overflow-hidden rounded-2xl text-left shadow-xl ring-2 transition sm:w-48";
  return (
    <section aria-label="Our trips" className="w-full">
      <h2 className="mb-2 text-left text-xs font-semibold uppercase tracking-[0.2em] text-white/80 sm:text-center">Our trips</h2>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
        {trips.map((t, i) => {
          const on = t.slug === slug;
          const sb = getSupabase();
          const own = sb ? tripIconUrl(sb, t) : null; // the trip's own picture wins
          const cover = own ?? (t.slug === DEFAULT_TRIP_SLUG ? "/images/places/sunset-town.jpg" : covers[t.id]);
          return (
            <div key={t.id} className={`${card} ${on ? "bg-white text-slate-900 ring-white" : "bg-black/40 text-white ring-white/20 backdrop-blur hover:ring-white/60"}`}>
              <button onClick={() => setCurrentTrip(t.slug)} aria-pressed={on} className="flex flex-1 flex-col text-left">
                <span className="block h-20 w-full bg-cover bg-center sm:h-24" style={{ backgroundImage: `${cover ? `url(${cover}), ` : ""}${GRADIENTS[i % GRADIENTS.length]}` }} />
                <span className="block px-3 pt-2 text-sm font-bold leading-tight sm:text-base">{t.title}</span>
                <span className={`block px-3 pt-0.5 text-[11px] ${on ? "text-slate-500" : "text-white/75"}`}>
                  {t.location ? `📍 ${t.location.split(",")[0]} · ` : ""}
                  {when(t)}
                </span>
              </button>
              <Link
                href={`/explore?trip=${encodeURIComponent(t.slug)}&play=1`}
                onClick={() => setCurrentTrip(t.slug)}
                className={`m-2 rounded-full py-1.5 text-center text-xs font-semibold sm:text-sm ${on ? "bg-teal-600 text-white hover:bg-teal-700" : "bg-white/90 text-teal-800 hover:bg-white"}`}
              >
                ▶ Play
              </Link>
            </div>
          );
        })}
        {canCreate && missing.length > 0 && (
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setMsg("");
              try {
                await addPlanned(missing);
                tripsChanged();
              } catch (e) {
                setMsg(e instanceof Error ? e.message : "Could not add the trips");
              }
              setBusy(false);
            }}
            className={`${card} items-center justify-center gap-1 border-2 border-dashed border-white/70 bg-black/30 p-3 text-center text-sm font-semibold text-white ring-transparent hover:bg-black/45`}
          >
            <span className="text-2xl">✨</span>
            {busy ? "Adding…" : `Add the ${missing.length} planned trip${missing.length > 1 ? "s" : ""}`}
            <span className="text-[11px] font-normal text-white/75">{missing.map((m) => m.title).join(" · ")}</span>
          </button>
        )}
        {canCreate && (
          <button onClick={() => setCreating(true)} className={`${card} items-center justify-center gap-1 border-2 border-dashed border-white/50 bg-black/20 p-3 text-sm font-semibold text-white ring-transparent hover:bg-black/40`}>
            <span className="text-2xl">＋</span> New trip
          </button>
        )}
      </div>
      {msg && <p className="mt-1 text-sm text-red-200">{msg}</p>}
      {creating && (
        <EditTripModal
          onClose={() => setCreating(false)}
          onSaved={(t) => setCurrentTrip(t.slug)}
        />
      )}
    </section>
  );
}
