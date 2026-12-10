import Link from "next/link";
import AuthButton from "@/components/AuthButton";
import ExploreView from "@/components/explore/ExploreView";

export const metadata = { title: "Explore – Phu Quoc Trip" };

export default function ExplorePage() {
  return (
    <main className="flex h-screen flex-col bg-slate-50">
      <header className="flex items-center justify-between bg-teal-700 px-6 py-3 text-white">
        <Link href="/" className="text-sm hover:underline">← Home</Link>
        <h1 className="font-semibold">Itinerary roadmap</h1>
        <AuthButton />
      </header>
      <ExploreView />
    </main>
  );
}
