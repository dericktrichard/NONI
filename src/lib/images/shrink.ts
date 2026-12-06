import { fitInside } from "@/lib/images/batch";

const BOX = { width: 640, height: 960 };
const QUALITY = 0.82;

/** Shrinks in the browser, because a request over about 4.5 MB is refused by the host. Browser only. */
export async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const size = fitInside(bitmap.width, bitmap.height, BOX.width, BOX.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", QUALITY),
    );
    if (!blob) throw new Error("no image");
    return blob;
  } finally {
    bitmap.close();
  }
}
