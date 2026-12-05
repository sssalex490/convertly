import type { PDFDocumentProxy } from "pdfjs-dist";
import { UserError } from "@/lib/errors";

type PdfJs = typeof import("pdfjs-dist");
let cached: Promise<PdfJs> | null = null;

/** Lazily loads PDF.js (browser only) and points it at its bundled worker. */
export function getPdfjs(): Promise<PdfJs> {
  if (!cached) {
    cached = import("pdfjs-dist").then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
      return pdfjs;
    });
    cached.catch(() => {
      cached = null;
    });
  }
  return cached;
}

export async function openPdf(file: Blob & { name?: string }): Promise<PDFDocumentProxy> {
  const pdfjs = await getPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  try {
    return await pdfjs.getDocument({ data }).promise;
  } catch (cause) {
    const name = (cause as { name?: string })?.name;
    const label = file.name ? `“${file.name}”` : "This PDF";
    if (name === "PasswordException") {
      throw new UserError(`${label} is password-protected. Remove the password and try again.`, {
        cause,
      });
    }
    throw new UserError(`${label} couldn’t be read. It may be damaged or not a valid PDF.`, {
      cause,
    });
  }
}
