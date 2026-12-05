import { UserError } from "@/lib/errors";
import { get2d, FORMAT_MIME, type AnyCanvas } from "@/lib/image/codec";

/**
 * Fallback encoders compiled to WebAssembly. They are loaded only when the
 * browser cannot encode a format natively (e.g. AVIF in Firefox/Safari) and run
 * entirely on the user’s device.
 */
export async function encodeWithWasm(
  canvas: AnyCanvas,
  format: "webp" | "avif",
  quality: number,
): Promise<Blob> {
  const imageData = get2d(canvas).getImageData(0, 0, canvas.width, canvas.height);
  try {
    if (format === "avif") {
      const { encode } = await import("@jsquash/avif");
      // `speed` 8 keeps encode times reasonable on phones.
      const buffer = await encode(imageData, { quality, speed: 8 });
      return new Blob([buffer], { type: FORMAT_MIME.avif });
    }
    const { encode } = await import("@jsquash/webp");
    const buffer = await encode(imageData, { quality });
    return new Blob([buffer], { type: FORMAT_MIME.webp });
  } catch (cause) {
    throw new UserError(
      `Couldn’t encode ${format.toUpperCase()} in this browser. Try PNG, JPG or another format.`,
      { cause },
    );
  }
}
