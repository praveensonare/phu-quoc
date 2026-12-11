"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "./supabase";
import { BUCKET, ICON_BUCKET } from "./media";
import type { Station } from "./types";

/** Stations of a trip in order, each with its media (signed URLs). */
export function useStations(tripId: string | undefined) {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb || !tripId) return;
    const [{ data: st }, { data: md }] = await Promise.all([
      sb.from("stations").select("*").eq("trip_id", tripId).order("position"),
      sb.from("station_media").select("*").eq("trip_id", tripId).order("created_at"),
    ]);
    const urls = new Map<string, string>();
    if (md?.length) {
      const { data: signed } = await sb.storage.from(BUCKET).createSignedUrls(md.map((m) => m.path), 3600);
      signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
    }
    setStations(
      (st ?? []).map((s) => ({
        ...s,
        iconUrl: s.icon_path ? sb.storage.from(ICON_BUCKET).getPublicUrl(s.icon_path).data.publicUrl : null,
        media: (md ?? []).filter((m) => m.station_id === s.id).map((m) => ({ ...m, url: urls.get(m.path) })),
      })),
    );
    setLoading(false);
  }, [tripId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return { stations, loading, reload: load };
}
