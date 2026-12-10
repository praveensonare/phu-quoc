"use client";
import { useEffect, useMemo, useState } from "react";
import Cropper from "react-easy-crop";
import { cropToBlob, type Area } from "@/lib/cropImage";

/** Round crop with zoom; calls onDone with the cropped JPEG. */
export default function ImageCropper({
  file,
  onDone,
  onCancel,
}: {
  file: File;
  onDone: (blob: Blob) => void;
  onCancel: () => void;
}) {
  const src = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(src), [src]);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [err, setErr] = useState("");

  async function apply() {
    if (!area) return;
    try {
      onDone(await cropToBlob(src, area));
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
          aspect={1}
          cropShape="round"
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, px) => setArea(px)}
        />
      </div>
      <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="mt-3 w-full" aria-label="Zoom" />
      <p className="text-xs text-slate-500">Drag to position, slide to zoom.</p>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onCancel} className="flex-1 rounded-lg bg-slate-100 py-2 text-sm">Cancel</button>
        <button type="button" onClick={apply} className="flex-1 rounded-lg bg-teal-600 py-2 text-sm font-medium text-white">Use this crop</button>
      </div>
    </div>
  );
}
