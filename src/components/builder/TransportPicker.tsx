import { TRANSPORTS, type Transport } from "@/lib/transport";

/** Pick the mode of transport used to reach a station. */
export default function TransportPicker({ value, onChange }: { value: Transport; onChange: (t: Transport) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
      {TRANSPORTS.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          aria-pressed={value === t.id}
          className={`flex flex-col items-center rounded-xl border px-1 py-2 text-[11px] leading-tight ${
            value === t.id ? "border-teal-600 bg-teal-50 font-semibold text-teal-800" : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          <span className="text-xl">{t.emoji}</span>
          {t.label}
        </button>
      ))}
    </div>
  );
}
