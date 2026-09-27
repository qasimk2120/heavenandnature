import { Bytes } from "firebase/firestore";

export const imageDataUrl = (value: unknown): string | undefined => {
  if (typeof value === "string" && value.startsWith("data:image/")) return value;
  if (value instanceof Bytes) return `data:image/webp;base64,${value.toBase64()}`;
  if (value instanceof Uint8Array) {
    let binary = "";
    for (const byte of value) binary += String.fromCharCode(byte);
    return `data:image/webp;base64,${btoa(binary)}`;
  }
  return undefined;
};

export async function compressProductPhoto(file: File): Promise<Bytes> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 20 * 1024 * 1024) throw new Error("Choose an image smaller than 20 MB.");
  const source = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the image.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close();
  let quality = 0.78;
  let blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Image compression failed.")), "image/webp", quality));
  while (blob.size > 620 * 1024 && quality > 0.35) {
    quality -= 0.1;
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Image compression failed.")), "image/webp", quality));
  }
  if (blob.size > 620 * 1024) throw new Error("This image is too detailed to fit safely in the product catalogue. Try a smaller photo.");
  return Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer()));
}
