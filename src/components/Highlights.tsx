import Section from "./Section";
import { highlights } from "@/data/trip";

export default function Highlights() {
  return (
    <Section title="What's waiting for us" subtitle="A taste of the island">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {highlights.map((h) => (
          <div key={h.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-3xl">{h.icon}</div>
            <h3 className="mt-3 font-semibold text-slate-800">{h.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{h.text}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
