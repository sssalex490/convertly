import { PDFDocument } from "pdf-lib";
import { throwIfAborted, UserError } from "@/lib/errors";
import { loadPdf, pdfBlob } from "@/lib/pdf/load";
import type { OutputFile } from "@/lib/tools/types";

/** Merges PDFs, in the given order, into one document. */
export async function mergePdfs(
  files: File[],
  hooks: { signal?: AbortSignal; onProgress?: (fraction: number) => void } = {},
): Promise<OutputFile> {
  if (files.length < 2) throw new UserError("Add at least two PDFs to merge.");
  const merged = await PDFDocument.create();
  merged.setProducer("Convertly");
  merged.setCreator("Convertly");

  for (let i = 0; i < files.length; i += 1) {
    throwIfAborted(hooks.signal);
    const source = await loadPdf(files[i]);
    const pages = await merged.copyPages(source, source.getPageIndices());
    for (const page of pages) merged.addPage(page);
    hooks.onProgress?.((i + 1) / files.length);
  }
  throwIfAborted(hooks.signal);
  const bytes = await merged.save();
  return { name: "merged.pdf", blob: pdfBlob(bytes), mime: "application/pdf" };
}
