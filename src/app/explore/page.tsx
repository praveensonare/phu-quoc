import Link from "next/link";
import ExploreMapLoader from "@/components/ExploreMapLoader";
import StopList from "@/components/StopList";

export const metadata = { title: "Explore – Phu Quoc Trip" };

export default function ExplorePage() {
  return (
    <main className="flex h-screen flex-col bg-slate-50">
      <header className="flex items-center justify-between bg-teal-700 px-6 py-3 text-white">
        <Link href="/" className="text-sm hover:underline">← Home</Link>
        <h1 className="font-semibold">Itinerary roadmap</h1>
        <span className="w-12" />
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className="max-h-64 overflow-y-auto p-4 md:max-h-none md:w-80">
          <StopList />
        </aside>
        <div className="min-h-0 flex-1">
          <ExploreMapLoader />
        </div>
      </div>
    </main>
  );
}
