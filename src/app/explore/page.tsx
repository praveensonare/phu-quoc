import Link from "next/link";
import AuthButton from "@/components/AuthButton";
import ExploreView from "@/components/explore/ExploreView";

export const metadata = { title: "Explore – Phu Quoc Trip" };

export default function ExplorePage() {
  return (
    <main className="flex h-dvh flex-col bg-slate-50">
      <header className="flex items-center justify-between gap-2 bg-teal-700 px-4 py-3 text-white sm:px-6">
        <Link href="/" className="shrink-0 text-sm hover:underline">← Home</Link>
        <h1 className="truncate font-semibold">Itinerary roadmap</h1>
        <AuthButton />
      </header>
      <ExploreView />
    </main>
  );
}
