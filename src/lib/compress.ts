/**
 * Shrinks photos and videos in the browser before upload, so they take less storage and
 * load quickly during the journey. Anything that cannot be compressed is uploaded as it is.
 */

export type Compressed = { blob: Blob; ext: string; type: string };

const PHOTO_MAX = 2048; // longest side, px: sharp on a full-screen laptop, a fraction of a phone photo's size
const VIDEO_MAX = 1280; // longest side, px (720p)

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
 * MP4 / MOV → 720p H.264 MP4 (sound kept) with the index at the front ("fast start"), so it starts playing
 * before it has fully downloaded. Uses the browser's own encoders (WebCodecs); where they are missing,
 * or any track (e.g. the sound) couldn't be kept, the original is uploaded instead.
 */
export async function compressVideo(file: File, onProgress?: (p: number) => void): Promise<Compressed> {
  if (typeof window === "undefined" || !("VideoEncoder" in window)) return keep(file);
  try {
    const mb = await import("mediabunny"); // loaded only when a video is uploaded
    const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target: new mb.BufferTarget() });
    const conversion = await mb.Conversion.init({
      input,
      output,
      tracks: "primary",
      showWarnings: false,
      video: (t) => {
        const landscape = t.displayWidth >= t.displayHeight;
        const size = Math.min(VIDEO_MAX, landscape ? t.displayWidth : t.displayHeight);
        const even = size - (size % 2);
        return { codec: "avc", quality: mb.QUALITY_MEDIUM, forceTranscode: true, ...(landscape ? { width: even } : { height: even }) };
      },
      audio: {}, // phone sound (AAC) is copied as is; anything else is re-encoded to what MP4 can hold
    });
    if (!conversion.isValid || conversion.discardedTracks.length) return keep(file);
    if (onProgress) conversion.onProgress = (p) => onProgress(Math.min(1, p));
    await conversion.execute();
    const buf = output.target.buffer;
    if (!buf || buf.byteLength >= file.size * 0.9) return keep(file); // not worth it
    return { blob: new Blob([buf], { type: "video/mp4" }), ext: "mp4", type: "video/mp4" };
  } catch {
    return keep(file);
  }
}
