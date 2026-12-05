import { buildOutputName } from "@/lib/filename";
import { throwIfAborted } from "@/lib/errors";
import { FORMAT_EXT, type ImageFormat } from "@/lib/image/codec";
import type { OutputFile } from "@/lib/tools/types";

export interface CompressOptions {
  /** 1–100 */
  quality: number;
  /** Longest side in px; 0 keeps the original dimensions. */
  maxDimension: number;
  /** `keep` retains the source format where the browser can encode it. */
  format: Exclude<ImageFormat, "avif" | "png"> | "keep";
}

const SOURCE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Compresses an image locally with browser-image-compression (runs in a Web
 * Worker). If the result would not be smaller, the original bytes are kept so
 * that "compress" never makes a file bigger.
 */
export async function compressImage(
  file: File,
  options: CompressOptions,
  hooks: { signal?: AbortSignal; onProgress?: (fraction: number) => void } = {},
): Promise<OutputFile> {
  throwIfAborted(hooks.signal);
  const { default: imageCompression } = await import("browser-image-compression");

  const sourceType = SOURCE_TYPES.has(file.type) ? file.type : "image/jpeg";
  const fileType =
    options.format === "keep" ? sourceType : options.format === "jpeg" ? "image/jpeg" : "image/webp";

  const result = await imageCompression(file, {
    maxSizeMB: 1024, // quality, not a size cap, drives the result
    maxWidthOrHeight: options.maxDimension > 0 ? options.maxDimension : undefined,
    initialQuality: Math.min(1, Math.max(0.01, options.quality / 100)),
    alwaysKeepResolution: options.maxDimension <= 0,
    fileType,
    useWebWorker: true,
    preserveExif: false,
    signal: hooks.signal,
    onProgress: (percent: number) => hooks.onProgress?.(percent / 100),
  });
  throwIfAborted(hooks.signal);

  const keepOriginal = result.size >= file.size;
  const blob: Blob = keepOriginal ? file : result;
  const outType = keepOriginal ? file.type : fileType;
  const ext =
    outType === "image/png"
      ? FORMAT_EXT.png
      : outType === "image/webp"
        ? FORMAT_EXT.webp
        : outType === "image/jpeg"
          ? FORMAT_EXT.jpeg
          : (file.name.split(".").pop() ?? "img");
  return {
    name: buildOutputName(file.name, { ext, suffix: keepOriginal ? "" : "-compressed" }),
    blob,
    mime: outType,
    note: keepOriginal ? "Already well optimized — original kept." : undefined,
  };
}
