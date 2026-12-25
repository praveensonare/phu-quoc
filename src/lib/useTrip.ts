"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabase } from "./supabase";
import { useUser } from "./useUser";
import { DEFAULT_TRIP_SLUG, useCurrentTripSlug } from "./currentTrip";
import { setSearchArea } from "./geocode";

export type Trip = {
  id: string;
  slug: string;
  title: string;
  location: string | null;
  start_date: string;
  end_date: string;
  icon_path?: string | null; // trip picture in the station-icons bucket (after migration 0015)
  icon_credit?: { author: string; license: string; source: string } | null;
};

export const TRIP_SLUG = DEFAULT_TRIP_SLUG;

/** Tell every trip list on the page that a trip was added or edited (e.g. its dates changed). */
export const tripsChanged = () => window.dispatchEvent(new Event("trips-changed"));

/** The trip currently open (see currentTrip), plus whether the current user can edit it. */
export function useTrip() {
  const user = useUser();
  const slug = useCurrentTripSlug();
  // What was loaded, and for which pick: after switching, the previous trip is never returned.
  const [got, setGot] = useState<{ for: string; trip: Trip | null; isAdmin: boolean } | null>(null);
  const latest = useRef(0); // ignore answers for a trip that is no longer the one open

  const load = useCallback(async () => {
    if (user === undefined) return;
    const run = ++latest.current;
    const sb = getSupabase();
    if (!sb) return setGot({ for: slug, trip: null, isAdmin: false });
    const { data } = await sb.from("trips").select("*").eq("slug", slug).maybeSingle();
    // An unknown or deleted trip falls back to Phú Quốc, else the earliest trip there is.
    const t: Trip | null =
      data ??
      (await sb.from("trips").select("*").eq("slug", DEFAULT_TRIP_SLUG).maybeSingle()).data ??
      (await sb.from("trips").select("*").order("start_date").limit(1).maybeSingle()).data;
    let admin = false;
    if (t && user) admin = Boolean((await sb.rpc("is_trip_admin", { p_trip: t.id })).data);
    if (run !== latest.current) return;
    if (t?.location) setSearchArea(t.location);
    setGot({ for: slug, trip: t, isAdmin: admin });
  }, [user, slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    window.addEventListener("trips-changed", load);
    return () => window.removeEventListener("trips-changed", load);
  }, [load]);

  const mine = got?.for === slug ? got : null;
  return { trip: mine?.trip ?? null, isAdmin: mine?.isAdmin ?? false, ready: !!mine, user, slug, reload: load };
}

/** Every trip, in date order, plus whether the user may create new ones (super admins). */
export function useTrips() {
  const user = useUser();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [canCreate, setCanCreate] = useState(false);

  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    // Earliest start first; same start → the shorter trip first.
    const { data } = await sb.from("trips").select("*").order("start_date").order("end_date").order("created_at");
    const byDate = (a: Trip, b: Trip) => a.start_date.localeCompare(b.start_date) || a.end_date.localeCompare(b.end_date);
    setTrips([...((data ?? []) as Trip[])].sort(byDate)); // stable: same dates keep the order they were added
    setCanCreate(user ? Boolean((await sb.rpc("is_super_admin")).data) : false);
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    window.addEventListener("trips-changed", load);
    return () => window.removeEventListener("trips-changed", load);
  }, [load]);

  return { trips, canCreate, reload: load };
}
