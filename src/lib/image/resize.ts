import { buildOutputName } from "@/lib/filename";
import { throwIfAborted, UserError } from "@/lib/errors";
import {
  createCanvas,
  decodeImage,
  encodeCanvas,
  FORMAT_EXT,
  FORMAT_MIME,
  get2d,
  type ImageFormat,
} from "@/lib/image/codec";
import { safeBackground } from "@/lib/image/convert";
import { MAX_PIXELS } from "@/lib/validation";
import type { OutputFile } from "@/lib/tools/types";

export type ResizeMode = "percent" | "fit" | "exact";

export interface SizeInput {
  srcWidth: number;
  srcHeight: number;
  mode: ResizeMode;
  /** Used by `percent` (1–1000). */
  percent?: number;
  /** Target width in px (0/undefined = unset). */
  width?: number;
  height?: number;
  allowUpscale: boolean;
}

export interface Size {
  width: number;
  height: number;
}

const clampDim = (n: number) => Math.max(1, Math.round(n));

/**
 * Computes the output dimensions.
 * - `percent`: scales both sides by the percentage.
 * - `fit`: keeps the aspect ratio and fits inside width × height (either may be omitted).
 * - `exact`: uses width × height as given (the aspect ratio may change).
 */
export function computeTargetSize(input: SizeInput): Size {
  const { srcWidth: sw, srcHeight: sh } = input;
  if (!(sw > 0 && sh > 0)) throw new UserError("The image has no pixels.");
  const w = input.width && input.width > 0 ? input.width : undefined;
  const h = input.height && input.height > 0 ? input.height : undefined;
  let size: Size;

  if (input.mode === "percent") {
    const p = Math.min(1000, Math.max(1, input.percent ?? 100)) / 100;
    size = { width: clampDim(sw * p), height: clampDim(sh * p) };
  } else if (input.mode === "exact") {
    if (!w || !h) throw new UserError("Enter both a width and a height.");
    size = { width: clampDim(w), height: clampDim(h) };
  } else {
    if (!w && !h) throw new UserError("Enter a width, a height, or both.");
    const scale = Math.min(w ? w / sw : Infinity, h ? h / sh : Infinity);
    size = { width: clampDim(sw * scale), height: clampDim(sh * scale) };
  }

  if (!input.allowUpscale && (size.width > sw || size.height > sh)) {
    if (input.mode === "exact") {
      size = { width: Math.min(size.width, sw), height: Math.min(size.height, sh) };
    } else {
      const down = Math.min(sw / size.width, sh / size.height);
      size = { width: clampDim(size.width * down), height: clampDim(size.height * down) };
    }
  }
  if (size.width * size.height > MAX_PIXELS) {
    throw new UserError("The requested size is too large for this device to process safely.");
  }
  return size;
}

export interface ResizeOptions extends Omit<SizeInput, "srcWidth" | "srcHeight"> {
  /** `keep` re-encodes in the source format. */
  format: ImageFormat | "keep";
  quality: number;
  background: string;
}

const KIND_FOR_TYPE: Record<string, ImageFormat> = {
  "image/png": "png",
  "image/jpeg": "jpeg",
  "image/webp": "webp",
  "image/avif": "avif",
};

export async function resizeImage(
  file: File,
  options: ResizeOptions,
  signal?: AbortSignal,
): Promise<OutputFile> {
  throwIfAborted(signal);
  const bitmap = await decodeImage(file);
  try {
    const size = computeTargetSize({
      ...options,
      srcWidth: bitmap.width,
      srcHeight: bitmap.height,
    });
    // GIF/BMP inputs have no matching output format; use PNG for them.
    const format: ImageFormat =
      options.format === "keep" ? (KIND_FOR_TYPE[file.type] ?? "png") : options.format;
    const canvas = createCanvas(size.width, size.height);
    const ctx = get2d(canvas);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (format === "jpeg") {
      ctx.fillStyle = safeBackground(options.background);
      ctx.fillRect(0, 0, size.width, size.height);
    }
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    throwIfAborted(signal);
    const blob = await encodeCanvas(canvas, format, options.quality);
    return {
      name: buildOutputName(file.name, {
        ext: FORMAT_EXT[format],
        suffix: `-${size.width}x${size.height}`,
      }),
      blob,
      mime: FORMAT_MIME[format],
    };
  } finally {
    bitmap.close();
  }
}
