import Hero from "@/components/Hero";
import Highlights from "@/components/Highlights";
import ItineraryPreview from "@/components/ItineraryPreview";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50">
      <Hero />
      <Highlights />
      <ItineraryPreview />
      <Footer />
    </main>
  );
}
