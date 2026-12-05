import { PDFDocument } from "pdf-lib";
import { buildOutputName, splitName } from "@/lib/filename";
import { pad } from "@/lib/format";
import { throwIfAborted, UserError } from "@/lib/errors";
import { loadPdf, pdfBlob } from "@/lib/pdf/load";
import { flattenPages, groupLabel, parsePageRanges } from "@/lib/pdf/ranges";
import type { OutputFile } from "@/lib/tools/types";

export type SplitMode = "every" | "ranges" | "extract";

export interface SplitOptions {
  mode: SplitMode;
  /** Page selection for `ranges` and `extract`, e.g. `1-3, 5`. */
  ranges: string;
}

async function pagesToPdf(source: PDFDocument, pages: number[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setProducer("Convertly");
  const copied = await doc.copyPages(
    source,
    pages.map((p) => p - 1),
  );
  for (const page of copied) doc.addPage(page);
  return doc.save();
}

/**
 * - `every`: one PDF per page
 * - `ranges`: one PDF per comma-separated range (`1-3, 5` -> two files)
 * - `extract`: all selected pages in a single PDF
 */
export async function splitPdf(
  file: File,
  options: SplitOptions,
  hooks: { signal?: AbortSignal; onProgress?: (fraction: number) => void } = {},
): Promise<OutputFile[]> {
  const source = await loadPdf(file);
  const count = source.getPageCount();
  const { base } = splitName(file.name);

  let groups: number[][];
  if (options.mode === "every") {
    groups = source.getPageIndices().map((i) => [i + 1]);
  } else {
    groups = parsePageRanges(options.ranges, count);
    if (options.mode === "extract") groups = [flattenPages(groups)];
  }
  if (options.mode === "every" && count < 2) {
    throw new UserError("This PDF has only one page, so there is nothing to split.");
  }

  const outputs: OutputFile[] = [];
  for (let i = 0; i < groups.length; i += 1) {
    throwIfAborted(hooks.signal);
    const bytes = await pagesToPdf(source, groups[i]);
    const suffix =
      options.mode === "extract"
        ? "-extracted"
        : options.mode === "every"
          ? `-page-${pad(groups[i][0], count)}`
          : `-pages-${groupLabel(groups[i])}`;
    outputs.push({
      name: buildOutputName(base, { ext: "pdf", suffix }),
      blob: pdfBlob(bytes),
      mime: "application/pdf",
    });
    hooks.onProgress?.((i + 1) / groups.length);
  }
  return outputs;
}
