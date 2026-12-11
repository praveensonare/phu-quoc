import type { Station, Todo } from "@/lib/types";
import { formatEta } from "@/lib/format";

/** Bulleted to-do items; each one opens its detail popup. */
export default function TodoList({ station, onOpen }: { station: Station; onOpen: (todo: Todo) => void }) {
  if (!station.todos.length) return null;
  return (
    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm marker:text-teal-600">
      {station.todos.map((t) => (
        <li key={t.id}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(t);
            }}
            className="py-1 text-left text-teal-800 underline-offset-2 hover:underline"
          >
            {t.text}
            {t.due_date && <span className="ml-1.5 whitespace-nowrap text-xs text-slate-500">🗓 {formatEta(t.due_date, t.due_time)}</span>}
            {t.media.length > 0 && <span className="ml-1.5 text-xs text-slate-400">📎 {t.media.length}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
