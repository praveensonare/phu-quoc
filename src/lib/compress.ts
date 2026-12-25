/**
 * Shrinks photos and videos in the browser before upload, so they take less storage and
 * load quickly during the journey. Anything that cannot be compressed is uploaded as it is.
 */

export type Compressed = { blob: Blob; ext: string; type: string; shrunk?: boolean };

const PHOTO_MAX = 2048; // longest side, px: sharp on a full-screen laptop, a fraction of a phone photo's size
const VIDEO_BOX = { long: 1920, short: 1080 }; // videos fit 1920×1080 (portrait: 1080×1920), never enlarged
const VIDEO_FPS = 30; // phones often film at 60 fps; 30 looks the same in the journey at half the size

const keep = (file: File): Compressed => ({
  blob: file,
  ext: (file.name.split(".").pop() || "bin").toLowerCase(),
  type: file.type,
});

const toBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));

/** JPEG / PNG / HEIC… → WebP (or JPEG where WebP can't be written), at most 2048 px on the long side. */
export async function compressImage(file: File): Promise<Compressed> {
  if (file.type === "image/gif" || file.type === "image/svg+xml") return keep(file); // animation / vector
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, PHOTO_MAX / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    const g = c.getContext("2d")!;
    let out = await (async () => {
      g.drawImage(bmp, 0, 0, c.width, c.height);
      const webp = await toBlob(c, "image/webp", 0.8);
      return webp?.type === "image/webp" ? { blob: webp, ext: "webp", type: "image/webp" } : null;
    })();
    if (!out) {
      // No WebP encoder (older Safari): JPEG, on white so transparent PNGs don't turn black.
      g.globalCompositeOperation = "destination-over";
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      const jpg = await toBlob(c, "image/jpeg", 0.82);
      out = jpg ? { blob: jpg, ext: "jpg", type: "image/jpeg" } : null;
    }
    bmp.close();
    // Keep the original when it is already smaller and the browser can show it.
    return out && (out.blob.size < file.size || !/^image\/(jpeg|png|webp)$/.test(file.type)) ? out : keep(file);
  } catch {
    return keep(file);
  }
}

/**
 * MP4 / MOV → H.264 MP4 that fits 1920×1080 (portrait 1080×1920), at most 30 fps, sound kept, with its index
 * at the front ("fast start") so it starts playing before it has fully downloaded. Uses the browser's own
 * encoders (WebCodecs); where they are missing, or any track (e.g. the sound) couldn't be kept, the original
 * is returned (with `shrunk` unset).
 */
export async function compressVideo(file: File | Blob, onProgress?: (p: number) => void): Promise<Compressed> {
  const original = file instanceof File ? keep(file) : { blob: file, ext: "mp4", type: file.type || "video/mp4" };
  if (typeof window === "undefined" || !("VideoEncoder" in window)) return original;
  try {
    const mb = await import("mediabunny"); // loaded only when a video is uploaded
    const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target: new mb.BufferTarget() });
    const conversion = await mb.Conversion.init({
      input,
      output,
      tracks: "primary",
      showWarnings: false,
      video: async (t) => {
        const w = t.displayWidth;
        const h = t.displayHeight;
        const landscape = w >= h;
        // Scale to fit the box (keeping the shape), never up; even sizes for the encoder.
        const scale = Math.min(1, (landscape ? VIDEO_BOX.long : VIDEO_BOX.short) / w, (landscape ? VIDEO_BOX.short : VIDEO_BOX.long) / h);
        const width = Math.max(2, Math.round((w * scale) / 2) * 2);
        const fps = await t.computePacketStats(120).then((st) => st.averagePacketRate).catch(() => 0);
        return { codec: "avc", quality: mb.QUALITY_MEDIUM, forceTranscode: true, width, ...(fps > VIDEO_FPS + 1 ? { frameRate: VIDEO_FPS } : {}) };
      },
      audio: {}, // phone sound (AAC) is copied as is; anything else is re-encoded to what MP4 can hold
    });
    if (!conversion.isValid || conversion.discardedTracks.length) return original;
    if (onProgress) conversion.onProgress = (p) => onProgress(Math.min(1, p));
    await conversion.execute();
    const buf = output.target.buffer;
    if (!buf || buf.byteLength >= file.size * 0.9) return original; // not worth it
    return { blob: new Blob([buf], { type: "video/mp4" }), ext: "mp4", type: "video/mp4", shrunk: true };
  } catch {
    return original;
  }
}

/**
 * Motion photos (Samsung, Google Pixel and others) are JPEGs with a short MP4 clip appended after the picture.
 * Returns that clip, or null for an ordinary photo.
 */
export async function motionPhotoClip(file: File): Promise<Blob | null> {
  if (!/^image\/jpe?g$/.test(file.type) && !/\.jpe?g$/i.test(file.name)) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  // An MP4 starts with a box "<size>ftyp"; look for it after the start of the file.
  for (let i = 1024; i < bytes.length - 12; i++) {
    if (bytes[i] === 0x66 && bytes[i + 1] === 0x74 && bytes[i + 2] === 0x79 && bytes[i + 3] === 0x70) {
      const start = i - 4;
      const size = (bytes[start] << 24) | (bytes[start + 1] << 16) | (bytes[start + 2] << 8) | bytes[start + 3];
      const brand = String.fromCharCode(...bytes.subarray(i + 4, i + 8));
      if (size >= 16 && size <= 64 && /^(isom|mp4[12]|mp42|avc1|iso\d|qt  |MSNV|M4V )/.test(brand) && bytes.length - start > 50_000)
        return new Blob([bytes.subarray(start)], { type: "video/mp4" });
    }
  }
  return null;
}
