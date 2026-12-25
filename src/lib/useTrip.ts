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
};

export const TRIP_SLUG = DEFAULT_TRIP_SLUG;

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
    // An unknown or deleted trip falls back to the first one.
    const t: Trip | null = data ?? (slug !== DEFAULT_TRIP_SLUG ? (await sb.from("trips").select("*").eq("slug", DEFAULT_TRIP_SLUG).maybeSingle()).data : null);
    let admin = false;
    if (t && user) admin = Boolean((await sb.rpc("is_trip_admin", { p_trip: t.id })).data);
    if (run !== latest.current) return;
    if (t?.location) setSearchArea(t.location);
    setGot({ for: slug, trip: t, isAdmin: admin });
  }, [user, slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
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
    const { data } = await sb.from("trips").select("*").order("start_date").order("created_at");
    setTrips(data ?? []);
    setCanCreate(user ? Boolean((await sb.rpc("is_super_admin")).data) : false);
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return { trips, canCreate, reload: load };
}
