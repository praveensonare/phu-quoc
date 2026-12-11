"use client";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { TRANSPORTS, transportOf, type Transport } from "@/lib/transport";
import type { Station } from "@/lib/types";

/** Link between two cards: shows and changes how you travel to `to`. */
export default function TransportConnector({ to, onChanged }: { to: Station; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const mode = transportOf(to.transport);

  async function change(t: Transport) {
    setBusy(true);
    await getSupabase()!.from("stations").update({ transport: t }).eq("id", to.id);
    await onChanged();
    setBusy(false);
  }

  return (
    <label className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-1 pl-2.5 pr-1 text-xs text-slate-600">
      <span className="text-base">{mode.emoji}</span>
      <select
        value={to.transport}
        disabled={busy}
        onChange={(e) => change(e.target.value as Transport)}
        aria-label={`How to travel to ${to.name}`}
        className="rounded-full bg-transparent py-1 pr-1 text-xs font-medium outline-none"
      >
        {TRANSPORTS.map((t) => (
          <option key={t.id} value={t.id}>{t.label}</option>
        ))}
      </select>
    </label>
  );
}
