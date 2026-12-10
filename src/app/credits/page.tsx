import Link from "next/link";
import credits from "@/data/credits.json";
import { places } from "@/data/trip";

export const metadata = { title: "Photo credits – Phu Quoc Trip" };

export default function CreditsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="text-sm text-teal-700 hover:underline">← Home</Link>
      <h1 className="mt-4 text-2xl font-bold text-slate-800">Photo credits</h1>
      <p className="mt-2 text-sm text-slate-500">Background photos are from Wikimedia Commons, resized and blended.</p>
      <ul className="mt-6 space-y-4">
        {credits.map((c) => (
          <li key={c.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="font-medium text-slate-800">{places.find((p) => p.id === c.id)?.name}</p>
            <p className="text-sm text-slate-600">
              “<a href={c.source} className="text-teal-700 underline">{c.title}</a>” by {c.author},{" "}
              <a href={c.licenseUrl} className="text-teal-700 underline">{c.license}</a>
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
