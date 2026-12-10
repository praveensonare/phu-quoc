import { travellers } from "@/data/trip";

export default function Travellers() {
  return (
    <ul className="flex flex-wrap justify-center gap-6">
      {travellers.map((t) => (
        <li key={t.name} className="flex w-20 flex-col items-center gap-2">
          {t.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.photo} alt={t.name} className="h-16 w-16 rounded-full border-2 border-white object-cover" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-white/20 text-2xl backdrop-blur">
              👤
            </div>
          )}
          <span className="text-center text-xs text-white">{t.name}</span>
        </li>
      ))}
    </ul>
  );
}
