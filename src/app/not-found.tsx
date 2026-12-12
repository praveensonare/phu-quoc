import HomeLink from "@/components/HomeLink";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center">
      <p className="text-5xl">🌴</p>
      <h1 className="text-2xl font-bold text-slate-800">This page doesn&apos;t exist</h1>
      <HomeLink tone="dark" />
    </main>
  );
}
