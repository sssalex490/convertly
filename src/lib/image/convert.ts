import { buildOutputName } from "@/lib/filename";
import { throwIfAborted } from "@/lib/errors";
import {
  createCanvas,
  decodeImage,
  encodeCanvas,
  FORMAT_EXT,
  FORMAT_MIME,
  get2d,
  type ImageFormat,
} from "@/lib/image/codec";
import type { OutputFile } from "@/lib/tools/types";

export interface ConvertOptions {
  format: ImageFormat;
  /** 1–100. Ignored for PNG (lossless). */
  quality: number;
  /** Colour used behind transparent pixels when the target has no alpha (JPG). */
  background: string;
}

const HEX = /^#[0-9a-f]{6}$/i;

export function safeBackground(value: string): string {
  return HEX.test(value) ? value : "#ffffff";
}

export async function convertImage(
  file: File,
  options: ConvertOptions,
  signal?: AbortSignal,
): Promise<OutputFile> {
  throwIfAborted(signal);
  const bitmap = await decodeImage(file);
  try {
    const canvas = createCanvas(bitmap.width, bitmap.height);
    const ctx = get2d(canvas);
    if (options.format === "jpeg") {
      ctx.fillStyle = safeBackground(options.background);
      ctx.fillRect(0, 0, bitmap.width, bitmap.height);
    }
    ctx.drawImage(bitmap, 0, 0);
    throwIfAborted(signal);
    const blob = await encodeCanvas(canvas, options.format, options.quality);
    throwIfAborted(signal);
    return {
      name: buildOutputName(file.name, { ext: FORMAT_EXT[options.format] }),
      blob,
      mime: FORMAT_MIME[options.format],
    };
  } finally {
    bitmap.close();
  }
}
