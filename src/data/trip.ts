// Placeholder content — replace with Supabase queries later.
export const trip = {
  title: "Phu Quoc Trip",
  dates: "December 13, 2026 – December 17, 2026",
  location: "Phu Quoc, Vietnam",
};

// Swap `photo` for real image URLs (or Supabase Storage URLs) later.
export const travellers = [
  { name: "Traveller 1", photo: "" },
  { name: "Traveller 2", photo: "" },
  { name: "Traveller 3", photo: "" },
  { name: "Traveller 4", photo: "" },
  { name: "Traveller 5", photo: "" },
];

// Background blend. Drop photos in public/images/places/<id>.jpg to use them;
// the gradient is the fallback.
export const places = [
  { id: "vinwonders", name: "VinWonders", gradient: "linear-gradient(160deg,#f97316,#ec4899)" },
  { id: "grand-world", name: "Grand World", gradient: "linear-gradient(160deg,#8b5cf6,#f59e0b)" },
  { id: "cable-car", name: "Hon Thom Cable Car", gradient: "linear-gradient(160deg,#0ea5e9,#14b8a6)" },
  { id: "sunset-town", name: "Sunset Town", gradient: "linear-gradient(160deg,#fb923c,#e11d48)" },
  { id: "kiss-bridge", name: "Kiss Bridge & Kiss of the Sea", gradient: "linear-gradient(160deg,#6366f1,#0f172a)" },
];

// Approximate coordinates, in visiting order.
export const stops = [
  { id: 1, name: "Grand World", day: "Dec 14", note: "Venice-style canals, shops & dinner", lat: 10.3325, lng: 103.8545 },
  { id: 2, name: "VinWonders", day: "Dec 15", note: "Theme park & safari at Bai Dai", lat: 10.3359, lng: 103.858 },
  { id: 3, name: "Hon Thom Cable Car", day: "Dec 16", note: "World's longest over-sea cable car", lat: 10.0125, lng: 104.0155 },
  { id: 4, name: "Sunset Town", day: "Dec 16", note: "Mediterranean-style town at An Thoi", lat: 10.02, lng: 104.017 },
  { id: 5, name: "Kiss Bridge", day: "Dec 16", note: "Sunset from the iconic bridge", lat: 10.0187, lng: 104.0192 },
  { id: 6, name: "Kiss of the Sea Show", day: "Dec 16", note: "Evening show on the water", lat: 10.0192, lng: 104.0182 },
];
