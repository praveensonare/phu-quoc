"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "./supabase";

export const AVATAR_BUCKET = "avatars";

export type Traveller = {
  id: string;
  trip_id: string;
  name: string;
  photo_path: string | null;
  position: number;
  photoUrl: string | null;
};

export function useTravellers(tripId: string | undefined) {
  const [travellers, setTravellers] = useState<Traveller[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb || !tripId) return;
    const { data } = await sb.from("travellers").select("*").eq("trip_id", tripId).order("position");
    setTravellers(
      (data ?? []).map((t) => ({
        ...t,
        photoUrl: t.photo_path ? sb.storage.from(AVATAR_BUCKET).getPublicUrl(t.photo_path).data.publicUrl : null,
      })),
    );
    setLoading(false);
  }, [tripId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return { travellers, loading, reload: load };
}
