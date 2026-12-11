"use client";
import { useState } from "react";
import Cropper from "react-easy-crop";
import { cropToBlob, type Area } from "@/lib/cropImage";

/** Crop with zoom. `shape="round"` for avatars; `rect` offers one or more aspect ratios. */
export default function ImageCropper({
  src,
  shape = "round",
  aspects = [{ label: "1:1", value: 1 }],
  onDone,
  onCancel,
}: {
  src: string;
  shape?: "round" | "rect";
  aspects?: { label: string; value: number }[];
  onDone: (blob: Blob) => void;
  onCancel: () => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState(aspects[0].value);
  const [area, setArea] = useState<Area | null>(null);
  const [err, setErr] = useState("");

  async function apply() {
    if (!area) return;
    try {
      const w = aspect >= 1 ? 640 : Math.round(640 * aspect);
      onDone(await cropToBlob(src, area, shape === "round" ? 512 : w, shape === "round" ? 512 : Math.round(w / aspect)));
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <div>
      <div className="relative h-72 w-full overflow-hidden rounded-xl bg-slate-900">
        <Cropper
          image={src}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          cropShape={shape}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, px) => setArea(px)}
        />
      </div>
      {aspects.length > 1 && (
        <div className="mt-3 flex gap-2 text-sm">
          {aspects.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => setAspect(a.value)}
              className={`flex-1 rounded-lg py-2 ${aspect === a.value ? "bg-teal-600 text-white" : "bg-slate-100"}`}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
      <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="mt-3 w-full" aria-label="Zoom" />
      <p className="text-xs text-slate-500">Drag to position, slide to zoom.</p>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onCancel} className="flex-1 rounded-lg bg-slate-100 py-2.5 text-sm">Cancel</button>
        <button type="button" onClick={apply} className="flex-1 rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white">Use this crop</button>
      </div>
    </div>
  );
}
