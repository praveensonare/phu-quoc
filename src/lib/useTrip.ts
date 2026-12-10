"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "./supabase";
import { useUser } from "./useUser";

export type Trip = {
  id: string;
  slug: string;
  title: string;
  location: string | null;
  start_date: string;
  end_date: string;
};

export const TRIP_SLUG = "phu-quoc-2026";

/** The single trip from Supabase, plus whether the current user can edit it. */
export function useTrip() {
  const user = useUser();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    const { data } = await sb.from("trips").select("*").eq("slug", TRIP_SLUG).maybeSingle();
    setTrip(data);
    if (data && user) {
      const { data: admin } = await sb.rpc("is_trip_admin", { p_trip: data.id });
      setIsAdmin(Boolean(admin));
    } else setIsAdmin(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  return { trip, isAdmin, reload: load };
}
