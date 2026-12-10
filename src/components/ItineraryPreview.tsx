import Section from "./Section";
import { sampleDays } from "@/data/trip";

export default function ItineraryPreview() {
  return (
    <Section title="Live itinerary" subtitle="Everyone can view. Family members sign in to edit.">
      <ol className="space-y-3">
        {sampleDays.map((d) => (
          <li key={d.day} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <span className="rounded-lg bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-800">{d.day}</span>
            <div>
              <p className="font-medium text-slate-800">{d.title}</p>
              <p className="text-sm text-slate-500">{d.note}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-slate-400">Sample data — will be powered by Supabase.</p>
    </Section>
  );
}
