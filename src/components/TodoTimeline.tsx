import type { Todo } from "@/lib/types";
import { fmtDay, fmtWindow } from "@/lib/format";
import { transportOf } from "@/lib/transport";

/** A station's activities as a timeline: day headings, time windows, how to get there, and notes. */
export default function TodoTimeline({
  todos,
  onOpen,
  tone = "card",
}: {
  todos: Todo[];
  onOpen?: (t: Todo) => void;
  tone?: "card" | "stage";
}) {
  const stage = tone === "stage";
  return (
    <ul className={`mt-2 space-y-1 border-l-2 pl-3 text-sm ${stage ? "border-white/40" : "border-teal-200"}`}>
      {todos.flatMap((t, idx) => {
        const prevDay = todos.slice(0, idx).reverse().find((x) => x.due_date)?.due_date;
        const day = t.due_date && t.due_date !== prevDay ? t.due_date : null;
        const when = fmtWindow(t.due_time, t.due_end_time);
        const how = t.transport ? transportOf(t.transport) : null;
        const text = (
          <>
            <span className="flex flex-wrap items-baseline gap-x-2">
              {when && (
                <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${stage ? "bg-white/20 text-white" : "bg-teal-50 text-teal-700"}`}>🕓 {when}</span>
              )}
              <span className={`font-medium ${stage ? "text-white" : "text-teal-900"}`}>{t.text}</span>
              {t.actual_date && (
                <span className={`whitespace-nowrap text-[11px] ${stage ? "text-white/80" : "text-slate-500"}`} title="When it really happened">
                  ⏱ {t.actual_time ? fmtWindow(t.actual_time, null) : fmtDay(t.actual_date)}
                </span>
              )}
              {t.media.length > 0 && <span className="text-xs opacity-60">📎 {t.media.length}</span>}
            </span>
            {(how || t.logistics) && (
              <span className={`mt-0.5 block text-xs ${stage ? "text-white/80" : "text-slate-500"}`}>
                {how && <span className="mr-1">{how.emoji}</span>}
                {t.logistics ?? how?.label}
              </span>
            )}
          </>
        );
        const body = t.iconUrl ? (
          <span className="flex items-start gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.iconUrl} alt="" className={`h-12 w-12 shrink-0 rounded-lg object-cover shadow-sm sm:h-14 sm:w-14 ${stage ? "ring-2 ring-white/50" : "ring-1 ring-slate-200"}`} />
            <span className="min-w-0 flex-1">{text}</span>
          </span>
        ) : (
          text
        );
        return [
          day && (
            <li key={`d-${t.id}`} className={`-ml-3 pl-3 pt-2 text-[11px] font-bold uppercase tracking-wide ${stage ? "text-white/70" : "text-slate-400"}`}>
              {fmtDay(day)}
            </li>
          ),
          <li key={t.id} className="relative">
            <span className={`absolute -left-[1.1rem] top-2 h-2 w-2 rounded-full ${stage ? "bg-white" : "bg-teal-500"}`} />
            {onOpen ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(t);
                }}
                className="block w-full py-1 text-left hover:opacity-80"
              >
                {body}
              </button>
            ) : (
              <div className="py-1">{body}</div>
            )}
          </li>,
        ];
      })}
    </ul>
  );
}
