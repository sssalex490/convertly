import { buildOutputName } from "@/lib/filename";
import { throwIfAborted, UserError } from "@/lib/errors";
import { openPdf } from "@/lib/pdf/pdfjs";
import type { OutputFile } from "@/lib/tools/types";

interface TextItemLike {
  str: string;
  hasEOL?: boolean;
}

/** Joins PDF.js text items into readable text, respecting line breaks. */
export function itemsToText(items: unknown[]): string {
  let out = "";
  for (const item of items) {
    const t = item as Partial<TextItemLike>;
    if (typeof t.str !== "string") continue;
    out += t.str;
    out += t.hasEOL ? "\n" : t.str && !t.str.endsWith(" ") ? " " : "";
  }
  return out.replace(/[ \t]+\n/g, "\n").trim();
}

/** Extracts the selectable text layer of a PDF. Scanned PDFs need OCR, which is not supported. */
export async function pdfToText(
  file: File,
  hooks: { signal?: AbortSignal; onProgress?: (fraction: number) => void } = {},
): Promise<OutputFile> {
  const pdf = await openPdf(file);
  try {
    const parts: string[] = [];
    for (let p = 1; p <= pdf.numPages; p += 1) {
      throwIfAborted(hooks.signal);
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      parts.push(itemsToText(content.items));
      page.cleanup();
      hooks.onProgress?.(p / pdf.numPages);
    }
    const text = parts.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join("\n\n");
    if (parts.every((t) => t.length === 0)) {
      throw new UserError(
        "No selectable text found. This PDF is probably a scan; OCR isn’t supported.",
      );
    }
    return {
      name: buildOutputName(file.name, { ext: "txt" }),
      blob: new Blob([text], { type: "text/plain;charset=utf-8" }),
      mime: "text/plain",
    };
  } finally {
    void pdf.loadingTask.destroy();
  }
}
