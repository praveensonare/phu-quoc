"use client";
import { Fragment, useEffect, useState } from "react";
import { DndContext, PointerSensor, TouchSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { getSupabase } from "@/lib/supabase";
import { deleteMedia, positionAfter } from "@/lib/media";
import { useStations } from "@/lib/useStations";
import type { Station, Todo } from "@/lib/types";
import StationCard from "./StationCard";
import TransportConnector from "./TransportConnector";
import AddStationButton from "./AddStationButton";
import StationFormModal from "./StationFormModal";
import SortableItem from "./SortableItem";
import TodoModal from "../TodoModal";
import UploadModal from "./UploadModal";

type Form = { station: Station } | { position: number } | null;

/** No-code route builder: Start → stations → Finish. Drag to reorder, "+ station" to insert. */
export default function TripBuilder({ tripId }: { tripId: string }) {
  const { stations, loading, reload } = useStations(tripId);
  const [form, setForm] = useState<Form>(null);
  const [order, setOrder] = useState<string[] | null>(null); // unsaved order of middle stations
  const [openTodo, setOpenTodo] = useState<{ stationId: string; todoId: string } | null>(null);
  const [uploadFor, setUploadFor] = useState<string | null>(null); // station id
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const start = stations.find((s) => s.kind === "start");
  const finish = stations.find((s) => s.kind === "finish");
  const savedMiddle = stations.filter((s) => s.kind === "station");
  const middle = order ? order.map((id) => savedMiddle.find((s) => s.id === id)!).filter(Boolean) : savedMiddle;
  const full = [start, ...middle, finish].filter(Boolean) as Station[];
  const dirty = order !== null;

  // Stops are shown in time order. When their saved order differs (a date was changed), save the shown order,
  // so a new stop added with "+ station" lands where it appears and untimed stops keep their place.
  useEffect(() => {
    if (loading || savedMiddle.every((st, i) => i === 0 || savedMiddle[i - 1].position < st.position)) return;
    const sb = getSupabase();
    if (!sb) return;
    Promise.all(savedMiddle.map((st, i) => sb.from("stations").update({ position: (i + 1) * 1000 }).eq("id", st.id))).then(() => reload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, savedMiddle.map((st) => `${st.id}:${st.position}`).join()]);

  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = middle.map((s) => s.id);
    setOrder(arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id))));
  }

  async function saveOrder() {
    if (!order) return;
    setSaving(true);
    setError("");
    const sb = getSupabase()!;
    const results = await Promise.all(
      order.map((id, i) => sb.from("stations").update({ position: (i + 1) * 1000 }).eq("id", id)),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) setError(failed.error.message);
    else {
      await reload();
      setOrder(null);
    }
    setSaving(false);
  }

  async function remove(s: Station) {
    if (!confirm(`Delete station "${s.name}" and its media?`)) return;
    const sb = getSupabase()!;
    await deleteMedia(sb, [...s.media, ...s.todos.flatMap((t) => t.media)]);
    await sb.from("stations").delete().eq("id", s.id);
    reload();
  }

  const open = (s: Station, t: Todo) => setOpenTodo({ stationId: s.id, todoId: t.id });
  const todoStation = openTodo && stations.find((s) => s.id === openTodo.stationId);
  const todoItem = todoStation?.todos.find((t) => t.id === openTodo?.todoId);

  if (loading) return <p className="text-slate-500">Loading…</p>;

  const addAfter = (s: Station) => {
    const next = full[full.indexOf(s) + 1];
    return (
      <AddStationButton
        onClick={dirty ? undefined : () => setForm({ position: positionAfter(full, full.indexOf(s)) })}
        connector={next && !dirty ? <TransportConnector to={next} onChanged={reload} /> : undefined}
      />
    );
  };

  return (
    <>
      {dirty && (
        <div className="sticky top-0 z-20 mb-4 flex flex-col gap-2 rounded-xl bg-amber-100 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between text-amber-900 shadow">
          <span>Order changed. Save to update the numbering.</span>
          <span className="flex gap-2 [&>button]:flex-1 sm:[&>button]:flex-none">
            <button onClick={() => setOrder(null)} disabled={saving} className="rounded-lg bg-white px-3 py-2">Cancel</button>
            <button onClick={saveOrder} disabled={saving} className="rounded-lg bg-teal-600 px-3 py-2 font-medium text-white disabled:opacity-60">
              {saving ? "Saving…" : "Save order"}
            </button>
          </span>
        </div>
      )}
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <p className="mb-3 text-xs text-slate-400">Drag ⠿ to reorder stations. Start and Finish stay in place.</p>

      <div>
        {start && (
          <Fragment>
            <StationCard station={start} index={0} onUpload={() => setUploadFor(start.id)} onEdit={() => setForm({ station: start })} onOpenTodo={(t) => open(start, t)} />
            {addAfter(start)}
          </Fragment>
        )}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={middle.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            {middle.map((s, i) => (
              <SortableItem key={s.id} id={s.id}>
                {(handle) => (
                  <>
                    <StationCard station={s} index={i + 1} handle={handle} onUpload={() => setUploadFor(s.id)} onEdit={() => setForm({ station: s })} onDelete={() => remove(s)} onOpenTodo={(t) => open(s, t)} />
                    {addAfter(s)}
                  </>
                )}
              </SortableItem>
            ))}
          </SortableContext>
        </DndContext>
        {finish && <StationCard station={finish} index={full.length - 1} onUpload={() => setUploadFor(finish.id)} onEdit={() => setForm({ station: finish })} onOpenTodo={(t) => open(finish, t)} />}
      </div>

      {todoStation && todoItem && (
        <TodoModal station={todoStation} todo={todoItem} isAdmin onClose={() => setOpenTodo(null)} onChanged={reload} />
      )}
      {uploadFor && stations.find((s) => s.id === uploadFor) && (
        <UploadModal station={stations.find((s) => s.id === uploadFor)!} onClose={() => setUploadFor(null)} onDone={reload} />
      )}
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
