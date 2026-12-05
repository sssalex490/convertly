import { PDFDocument } from "pdf-lib";
import { throwIfAborted, UserError } from "@/lib/errors";
import { createCanvas, decodeImage, encodeCanvas, get2d } from "@/lib/image/codec";
import { pdfBlob } from "@/lib/pdf/load";
import { sniffKind } from "@/lib/validation";
import type { OutputFile } from "@/lib/tools/types";

export type PageSize = "fit" | "a4" | "letter";
export type Margin = "none" | "small" | "large";

export interface ImagesToPdfOptions {
  pageSize: PageSize;
  margin: Margin;
}

/** Page sizes in PDF points (1/72 inch), portrait. */
export const PAGE_SIZES: Record<Exclude<PageSize, "fit">, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};
export const MARGINS: Record<Margin, number> = { none: 0, small: 24, large: 48 };

/**
 * Reads the EXIF orientation (1–8) from a JPEG. Returns 1 when absent.
 * Used to decide whether a JPEG can be embedded as-is or must be re-drawn.
 */
export function readJpegOrientation(bytes: Uint8Array): number {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) return 1;
    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) return 1; // start of scan / end of image
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (marker === 0xe1 && length >= 14) {
      const start = offset + 4;
      const isExif =
        bytes[start] === 0x45 && bytes[start + 1] === 0x78 && bytes[start + 2] === 0x69 && bytes[start + 3] === 0x66;
      if (isExif) {
        const tiff = start + 6;
        const little = bytes[tiff] === 0x49;
        const u16 = (o: number) =>
          little ? bytes[o] | (bytes[o + 1] << 8) : (bytes[o] << 8) | bytes[o + 1];
        const u32 = (o: number) =>
          little
            ? (bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24)) >>> 0
            : ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
        const ifd = tiff + u32(tiff + 4);
        if (ifd + 2 > bytes.length) return 1;
        const entries = u16(ifd);
        for (let i = 0; i < entries; i += 1) {
          const entry = ifd + 2 + i * 12;
          if (entry + 12 > bytes.length) return 1;
          if (u16(entry) === 0x0112) {
            const value = u16(entry + 8);
            return value >= 1 && value <= 8 ? value : 1;
          }
        }
      }
    }
    offset += 2 + length;
  }
  return 1;
}

interface Embedded {
  image: Awaited<ReturnType<PDFDocument["embedPng"]>>;
}

async function embedImage(doc: PDFDocument, file: File): Promise<Embedded> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffKind(bytes.subarray(0, 16));
  try {
    if (kind === "png") return { image: await doc.embedPng(bytes) };
    if (kind === "jpeg" && readJpegOrientation(bytes) === 1) {
      return { image: await doc.embedJpg(bytes) };
    }
  } catch {
    // fall through to the re-encode path (e.g. CMYK JPEG, 16-bit PNG)
  }
  // Re-draw through a canvas: applies EXIF rotation and supports WebP/AVIF/GIF/BMP.
  const bitmap = await decodeImage(file);
  try {
    const canvas = createCanvas(bitmap.width, bitmap.height);
    const ctx = get2d(canvas);
    ctx.drawImage(bitmap, 0, 0);
    const png = await encodeCanvas(canvas, "png", 100);
    return { image: await doc.embedPng(new Uint8Array(await png.arrayBuffer())) };
  } finally {
    bitmap.close();
  }
}

/** Places each image on its own page, in the given order. */
export async function imagesToPdf(
  files: File[],
  options: ImagesToPdfOptions,
  hooks: { signal?: AbortSignal; onProgress?: (fraction: number) => void } = {},
): Promise<OutputFile> {
  if (files.length === 0) throw new UserError("Add at least one image.");
  const doc = await PDFDocument.create();
  doc.setProducer("Convertly");
  doc.setCreator("Convertly");
  const margin = MARGINS[options.margin];

  for (let i = 0; i < files.length; i += 1) {
    throwIfAborted(hooks.signal);
    const { image } = await embedImage(doc, files[i]);
    const iw = image.width;
    const ih = image.height;

    if (options.pageSize === "fit") {
      const page = doc.addPage([iw + margin * 2, ih + margin * 2]);
      page.drawImage(image, { x: margin, y: margin, width: iw, height: ih });
    } else {
      const [pw, ph] = PAGE_SIZES[options.pageSize];
      const landscape = iw > ih;
      const w = landscape ? ph : pw;
      const h = landscape ? pw : ph;
      const scale = Math.min((w - margin * 2) / iw, (h - margin * 2) / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const page = doc.addPage([w, h]);
      page.drawImage(image, { x: (w - dw) / 2, y: (h - dh) / 2, width: dw, height: dh });
    }
    hooks.onProgress?.((i + 1) / files.length);
  }
  throwIfAborted(hooks.signal);
  return { name: "images.pdf", blob: pdfBlob(await doc.save()), mime: "application/pdf" };
}
