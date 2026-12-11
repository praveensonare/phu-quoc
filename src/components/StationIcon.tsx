/** Card icon: keeps the cropped shape (square or landscape). */
export default function StationIcon({ url, className = "h-20" }: { url: string | null; className?: string }) {
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className={`${className} w-auto max-w-[7.5rem] shrink-0 rounded-lg object-cover shadow-sm`} />;
}
