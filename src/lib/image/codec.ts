import { UserError } from "@/lib/errors";
import { MAX_PIXELS } from "@/lib/validation";

export type ImageFormat = "png" | "jpeg" | "webp" | "avif";

export const FORMAT_MIME: Record<ImageFormat, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
};

export const FORMAT_EXT: Record<ImageFormat, string> = {
  png: "png",
  jpeg: "jpg",
  webp: "webp",
  avif: "avif",
};

export function isImageFormat(value: unknown): value is ImageFormat {
  return value === "png" || value === "jpeg" || value === "webp" || value === "avif";
}

export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;
export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function createCanvas(width: number, height: number): AnyCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function get2d(canvas: AnyCanvas): Ctx2D {
  const ctx = canvas.getContext("2d") as Ctx2D | null;
  if (!ctx) throw new UserError("Your browser could not create a drawing surface for this image.");
  return ctx;
}

/** Decodes an image file, honouring EXIF orientation. */
export async function decodeImage(file: Blob): Promise<ImageBitmap> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (cause) {
    throw new UserError(
      "Your browser couldn’t decode this image. It may be corrupted or use an unsupported format.",
      { cause },
    );
  }
  if (bitmap.width * bitmap.height > MAX_PIXELS) {
    bitmap.close();
    throw new UserError(
      `This image is too large to process safely (over ${Math.round(MAX_PIXELS / 1_000_000)} megapixels).`,
    );
  }
  return bitmap;
}

async function nativeEncode(canvas: AnyCanvas, mime: string, quality: number): Promise<Blob | null> {
  try {
    if (typeof OffscreenCanvas !== "undefined" && canvas instanceof OffscreenCanvas) {
      return await canvas.convertToBlob({ type: mime, quality });
    }
    return await new Promise<Blob | null>((resolve) =>
      (canvas as HTMLCanvasElement).toBlob(resolve, mime, quality),
    );
  } catch {
    return null;
  }
}

/**
 * Encodes a canvas to the requested format at `quality` (1–100).
 *
 * Browsers silently fall back to PNG for formats they can’t encode, so the
 * result’s MIME type is verified. WebP and AVIF then fall back to bundled
 * WebAssembly encoders (@jsquash) which run locally as well.
 */
export async function encodeCanvas(
  canvas: AnyCanvas,
  format: ImageFormat,
  quality: number,
): Promise<Blob> {
  const q = Math.min(1, Math.max(0.01, quality / 100));
  const mime = FORMAT_MIME[format];
  const native = await nativeEncode(canvas, mime, q);
  if (native && native.type === mime) return native;

  if (format === "webp" || format === "avif") {
    const { encodeWithWasm } = await import("@/lib/image/wasm-encoders");
    return encodeWithWasm(canvas, format, quality);
  }
  throw new UserError(`Your browser can’t encode ${format.toUpperCase()} images.`);
}
