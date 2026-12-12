import HomeLink from "@/components/HomeLink";
import AuthButton from "@/components/AuthButton";
import ExploreView from "@/components/explore/ExploreView";

export const metadata = { title: "Explore – Phu Quoc Trip" };

export default function ExplorePage() {
  return (
    <main className="flex h-dvh flex-col bg-slate-50">
      <header className="flex items-center justify-between gap-2 bg-teal-700 px-4 py-3 text-white sm:px-6">
        <HomeLink />
        <h1 className="truncate font-semibold">Our journey</h1>
        <AuthButton />
      </header>
      <ExploreView />
    </main>
  );
}
