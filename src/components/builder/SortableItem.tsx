"use client";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

/** Wraps a station so it can be dragged by its handle. */
export default function SortableItem({
  id,
  children,
}: {
  id: string;
  children: (handle: React.ReactNode) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button
      type="button"
      aria-label="Drag to reorder"
      {...attributes}
      {...listeners}
      className="cursor-grab touch-none select-none flex h-11 w-9 shrink-0 items-center justify-center self-start rounded text-2xl text-slate-400 hover:text-slate-700 active:cursor-grabbing"
    >
      ⠿
    </button>
  );
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1, position: "relative", zIndex: isDragging ? 10 : 0 }}
    >
      {children(handle)}
    </div>
  );
}
