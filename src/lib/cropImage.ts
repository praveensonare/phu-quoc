export type Area = { x: number; y: number; width: number; height: number };

/** Crops the chosen area of an image to a JPEG of the given size. */
export async function cropToBlob(src: string, area: Area, width = 512, height = width): Promise<Blob> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Could not read this image. Try a JPG or PNG."));
    i.crossOrigin = "anonymous";
    i.src = src;
  });
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  c.getContext("2d")!.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, width, height);
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("Crop failed"))), "image/jpeg", 0.9),
  );
}
