/** Reduce una imagen a ~520px y la devuelve como webp en base64 (cabe bien en localStorage). */
export function shrinkImage(file: File | null | undefined): Promise<string | null> {
  return new Promise(resolve => {
    if (!file || !file.type.startsWith("image/")) return resolve(null);
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(1, 520 / Math.max(im.width, im.height));
      const c = document.createElement("canvas");
      c.width = Math.round(im.width * s);
      c.height = Math.round(im.height * s);
      c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/webp", 0.88));
    };
    im.onerror = () => resolve(null);
    im.src = url;
  });
}
