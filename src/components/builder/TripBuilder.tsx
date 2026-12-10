"use client";
import { Fragment, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { deleteMedia, positionAfter } from "@/lib/media";
import { useStations } from "@/lib/useStations";
import type { Station } from "@/lib/types";
import StationCard from "./StationCard";
import AddStationButton from "./AddStationButton";
import StationFormModal from "./StationFormModal";

type Form = { station: Station } | { position: number } | null;

/** No-code route builder: Start → stations → Finish, with "+ station" between any two. */
export default function TripBuilder({ tripId }: { tripId: string }) {
  const { stations, loading, reload } = useStations(tripId);
  const [form, setForm] = useState<Form>(null);

  async function remove(s: Station) {
    if (!confirm(`Delete station "${s.name}" and its media?`)) return;
    const sb = getSupabase()!;
    await deleteMedia(sb, s.media);
    await sb.from("stations").delete().eq("id", s.id);
    reload();
  }

  if (loading) return <p className="text-slate-500">Loading…</p>;

  return (
    <>
      <div>
        {stations.map((s, i) => (
          <Fragment key={s.id}>
            <StationCard
              station={s}
              index={i}
              onEdit={() => setForm({ station: s })}
              onDelete={s.kind === "station" ? () => remove(s) : undefined}
            />
            {i < stations.length - 1 && <AddStationButton onClick={() => setForm({ position: positionAfter(stations, i) })} />}
          </Fragment>
        ))}
      </div>
      {form && (
        <StationFormModal
          tripId={tripId}
          station={"station" in form ? form.station : undefined}
          position={"position" in form ? form.position : undefined}
          onClose={() => setForm(null)}
          onSaved={reload}
        />
      )}
    </>
  );
}
