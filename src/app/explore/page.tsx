import HomeLink from "@/components/HomeLink";
import AuthButton from "@/components/AuthButton";
import TripSwitcher from "@/components/TripSwitcher";
import ExploreView from "@/components/explore/ExploreView";

export const metadata = { title: "Explore – Family trips" };

export default function ExplorePage() {
  return (
    <main className="flex h-dvh flex-col bg-slate-50">
      <header className="flex items-center justify-between gap-2 bg-teal-700 px-4 py-3 text-white sm:px-6">
        <HomeLink />
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="hidden truncate font-semibold sm:block">Our journey</h1>
          <TripSwitcher variant="menu" />
        </div>
        <AuthButton />
      </header>
      <ExploreView />
    </main>
  );
}
