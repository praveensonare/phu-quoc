import Link from "next/link";

/** House icon that returns to the trip's home page. `light` for dark/teal headers, `dark` for light pages. */
export default function HomeLink({ tone = "light", label = true }: { tone?: "light" | "dark"; label?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Home"
      title="Trip home page"
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium ${
        tone === "light" ? "bg-white/15 text-white hover:bg-white/25" : "bg-teal-50 text-teal-800 hover:bg-teal-100"
      }`}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 11l9-8 9 8" />
        <path d="M5 10v10h5v-6h4v6h5V10" />
      </svg>
      {label && <span className="hidden sm:inline">Home</span>}
    </Link>
  );
}
