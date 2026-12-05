import { UserError } from "@/lib/errors";
import { isImageFormat } from "@/lib/image/codec";
import type { Runner, Settings } from "@/lib/tools/types";

const str = (s: Settings, key: string, fallback = ""): string => {
  const v = s[key];
  return v === undefined || v === null ? fallback : String(v);
};
const num = (s: Settings, key: string, fallback: number): number => {
  const raw = s[key];
  if (raw === "" || raw === undefined) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
};
const optNum = (s: Settings, key: string): number | undefined => {
  const raw = s[key];
  if (raw === "" || raw === undefined) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/**
 * Runner implementations, keyed by `ToolMeta.runner`.
 * Each one lazily imports its heavy dependencies so that pages only download
 * the code for the tool being used.
 */
export const RUNNERS: Record<string, Runner> = {
  "convert-image": async ([file], s, ctx) => {
    const format = str(s, "format", "webp");
    if (!isImageFormat(format)) throw new UserError("Choose an output format.");
    const { convertImage } = await import("@/lib/image/convert");
    ctx.onProgress(0.1);
    const out = await convertImage(
      file,
      { format, quality: num(s, "quality", 85), background: str(s, "background", "#ffffff") },
      ctx.signal,
    );
    ctx.onProgress(1);
    return [out];
  },

  "compress-image": async ([file], s, ctx) => {
    const { compressImage } = await import("@/lib/image/compress");
    const format = str(s, "format", "keep");
    return [
      await compressImage(
        file,
        {
          quality: num(s, "quality", 75),
          maxDimension: num(s, "maxDimension", 0),
          format: format === "jpeg" || format === "webp" ? format : "keep",
        },
        { signal: ctx.signal, onProgress: ctx.onProgress },
      ),
    ];
  },

  "resize-image": async ([file], s, ctx) => {
    const { resizeImage } = await import("@/lib/image/resize");
    const format = str(s, "format", "keep");
    const mode = str(s, "mode", "percent");
    ctx.onProgress(0.1);
    const out = await resizeImage(
      file,
      {
        mode: mode === "fit" || mode === "exact" ? mode : "percent",
        percent: num(s, "percent", 50),
        width: optNum(s, "width"),
        height: optNum(s, "height"),
        allowUpscale: s.allowUpscale === true,
        format: format === "keep" || isImageFormat(format) ? (format as never) : "keep",
        quality: num(s, "quality", 90),
        background: str(s, "background", "#ffffff"),
      },
      ctx.signal,
    );
    ctx.onProgress(1);
    return [out];
  },

  "images-to-pdf": async (files, s, ctx) => {
    const { imagesToPdf } = await import("@/lib/pdf/from-images");
    const pageSize = str(s, "pageSize", "a4");
    const margin = str(s, "margin", "small");
    return [
      await imagesToPdf(
        files,
        {
          pageSize: pageSize === "fit" || pageSize === "letter" ? pageSize : "a4",
          margin: margin === "none" || margin === "large" ? margin : "small",
        },
        { signal: ctx.signal, onProgress: ctx.onProgress },
      ),
    ];
  },

  "merge-pdf": async (files, _s, ctx) => {
    const { mergePdfs } = await import("@/lib/pdf/merge");
    return [await mergePdfs(files, { signal: ctx.signal, onProgress: ctx.onProgress })];
  },

  "split-pdf": async ([file], s, ctx) => {
    const { splitPdf } = await import("@/lib/pdf/split");
    const mode = str(s, "mode", "every");
    return splitPdf(
      file,
      { mode: mode === "ranges" || mode === "extract" ? mode : "every", ranges: str(s, "ranges") },
      { signal: ctx.signal, onProgress: ctx.onProgress },
    );
  },

  "pdf-to-images": async ([file], s, ctx) => {
    const { pdfToImages } = await import("@/lib/pdf/to-images");
    const format = str(s, "format", "png");
    return pdfToImages(
      file,
      {
        format: format === "jpeg" || format === "webp" ? format : "png",
        dpi: Math.min(600, Math.max(36, num(s, "dpi", 150))),
        quality: num(s, "quality", 90),
        pages: str(s, "pages", "all"),
      },
      { signal: ctx.signal, onProgress: ctx.onProgress },
    );
  },

  "text-to-pdf": async ([file], s, ctx) => {
    const { textToPdf } = await import("@/lib/pdf/from-text");
    return [
      await textToPdf(
        file,
        {
          pageSize: str(s, "pageSize", "a4") === "letter" ? "letter" : "a4",
          fontSize: Math.min(18, Math.max(8, num(s, "fontSize", 11))),
        },
        { signal: ctx.signal },
      ),
    ];
  },

  "pdf-to-text": async ([file], _s, ctx) => {
    const { pdfToText } = await import("@/lib/pdf/to-text");
    return [await pdfToText(file, { signal: ctx.signal, onProgress: ctx.onProgress })];
  },
};
