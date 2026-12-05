import { buildOutputName, splitName } from "@/lib/filename";
import { pad } from "@/lib/format";
import { throwIfAborted, UserError } from "@/lib/errors";
import {
  createCanvas,
  encodeCanvas,
  FORMAT_EXT,
  FORMAT_MIME,
  get2d,
  type ImageFormat,
} from "@/lib/image/codec";
import { openPdf } from "@/lib/pdf/pdfjs";
import { flattenPages, parsePageRanges } from "@/lib/pdf/ranges";
import { MAX_PIXELS } from "@/lib/validation";
import type { OutputFile } from "@/lib/tools/types";

export interface PdfToImageOptions {
  format: Extract<ImageFormat, "png" | "jpeg" | "webp">;
  /** Render resolution; 72 dpi equals the PDF’s native point size. */
  dpi: number;
  quality: number;
  /** `all` or a page selection like `1-3, 5`. */
  pages: string;
}

/** Reduces `scale` so that the rendered page stays under the pixel budget. */
export function limitScale(widthPt: number, heightPt: number, scale: number): number {
  const pixels = widthPt * scale * (heightPt * scale);
  if (pixels <= MAX_PIXELS / 2) return scale;
  return Math.sqrt(MAX_PIXELS / 2 / (widthPt * heightPt));
}

export async function pdfToImages(
  file: File,
  options: PdfToImageOptions,
  hooks: { signal?: AbortSignal; onProgress?: (fraction: number) => void } = {},
): Promise<OutputFile[]> {
  const pdf = await openPdf(file);
  try {
    const count = pdf.numPages;
    const wanted =
      options.pages.trim().toLowerCase() === "all" || options.pages.trim() === ""
        ? Array.from({ length: count }, (_, i) => i + 1)
        : flattenPages(parsePageRanges(options.pages, count));
    if (wanted.length === 0) throw new UserError("No pages selected.");

    const { base } = splitName(file.name);
    const outputs: OutputFile[] = [];
    for (let i = 0; i < wanted.length; i += 1) {
      throwIfAborted(hooks.signal);
      const page = await pdf.getPage(wanted[i]);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = limitScale(baseViewport.width, baseViewport.height, options.dpi / 72);
      const viewport = page.getViewport({ scale });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const ctx = get2d(canvas);
      // PDF pages are transparent by default; paint white so JPG/PNG look right.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const task = page.render({
        canvas: canvas as HTMLCanvasElement,
        canvasContext: ctx as CanvasRenderingContext2D,
        viewport,
      });
      const onAbort = () => task.cancel();
      hooks.signal?.addEventListener("abort", onAbort, { once: true });
      try {
        await task.promise;
      } finally {
        hooks.signal?.removeEventListener("abort", onAbort);
      }
      throwIfAborted(hooks.signal);
      const blob = await encodeCanvas(canvas, options.format, options.quality);
      page.cleanup();
      outputs.push({
        name: buildOutputName(base, {
          ext: FORMAT_EXT[options.format],
          suffix: `-page-${pad(wanted[i], count)}`,
        }),
        blob,
        mime: FORMAT_MIME[options.format],
      });
      hooks.onProgress?.((i + 1) / wanted.length);
    }
    return outputs;
  } finally {
    void pdf.loadingTask.destroy();
  }
}
