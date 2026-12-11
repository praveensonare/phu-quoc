import { formatEta } from "@/lib/format";
import type { Media } from "@/lib/types";

/** Title, description and where/when an item was added. */
export default function MediaMeta({ media, className = "" }: { media: Media; className?: string }) {
  const when = formatEta(media.taken_date, media.taken_time);
  const where = media.lat != null && media.lng != null ? `${media.lat.toFixed(4)}, ${media.lng.toFixed(4)}` : null;
  return (
    <div className={className}>
      {media.title && <p className="mt-2 text-base font-semibold text-slate-800">{media.title}</p>}
      {media.description && <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-600">{media.description}</p>}
      {(when || where) && (
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
          {when && <span>🗓 {when}</span>}
          {where && (
            <a href={`https://www.openstreetmap.org/?mlat=${media.lat}&mlon=${media.lng}#map=17/${media.lat}/${media.lng}`} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
              📍 {where}
              {media.loc_source && ` (${media.loc_source === "device" ? "device" : "station"})`}
            </a>
          )}
        </p>
      )}
    </div>
  );
}
