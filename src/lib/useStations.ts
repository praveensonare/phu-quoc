"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "./supabase";
import { BUCKET, ICON_BUCKET } from "./media";
import type { Media, Station } from "./types";
import { chronological } from "./chronological";

/** Stations of a trip in time order (earliest first; activities too), each with its media (signed URLs). */
export function useStations(tripId: string | undefined) {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb || !tripId) return;
    const [{ data: st }, { data: md }, { data: td }] = await Promise.all([
      sb.from("stations").select("*").eq("trip_id", tripId).order("position"),
      sb.from("station_media").select("*").eq("trip_id", tripId).order("created_at"),
      sb.from("station_todos").select("*").eq("trip_id", tripId).order("position"),
    ]);
    const urls = new Map<string, string>();
    const paths = (md ?? []).flatMap((m) => (m.path ? [m.path as string] : []));
    if (paths.length) {
      const { data: signed } = await sb.storage.from(BUCKET).createSignedUrls(paths, 3600);
      signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
    }
    const withUrl = (m: Media): Media => ({ ...m, url: m.path ? urls.get(m.path) : undefined });
    setStations(
      chronological((st ?? []).map((s) => ({
        ...s,
        iconUrl: s.icon_path ? sb.storage.from(ICON_BUCKET).getPublicUrl(s.icon_path).data.publicUrl : null,
        media: (md ?? []).filter((m) => m.station_id === s.id && !m.todo_id && m.kind !== "note").map(withUrl),
        todos: (td ?? [])
          .filter((t) => t.station_id === s.id)
          .map((t) => ({
            ...t,
            iconUrl: t.icon_path ? sb.storage.from(ICON_BUCKET).getPublicUrl(t.icon_path).data.publicUrl : null,
            media: (md ?? []).filter((m) => m.todo_id === t.id).map(withUrl),
          })),
      }))),
    );
    setLoading(false);
  }, [tripId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return { stations, loading, reload: load };
}
