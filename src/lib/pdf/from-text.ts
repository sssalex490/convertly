import { PDFDocument, StandardFonts, type PDFFont } from "pdf-lib";
import { buildOutputName } from "@/lib/filename";
import { throwIfAborted, UserError } from "@/lib/errors";
import { pdfBlob } from "@/lib/pdf/load";
import { PAGE_SIZES, type PageSize } from "@/lib/pdf/from-images";
import type { OutputFile } from "@/lib/tools/types";

export interface TextToPdfOptions {
  pageSize: Exclude<PageSize, "fit">;
  fontSize: number;
}

/** Replaces characters the built-in PDF font can’t draw. Returns the text and how many were replaced. */
export function toSupportedText(text: string, supported: Set<number>): { text: string; replaced: number } {
  let replaced = 0;
  let out = "";
  const normalized = text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
  for (const ch of normalized) {
    const cp = ch.codePointAt(0)!;
    if (ch === "\n" || supported.has(cp)) {
      out += ch;
    } else {
      out += "?";
      replaced += 1;
    }
  }
  return { text: out, replaced };
}

/** Greedy word-wrap that also breaks words longer than a line. */
export function wrapLine(line: string, maxWidth: number, font: PDFFont, size: number): string[] {
  if (line === "") return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of line.split(/(?<= )/)) {
    const candidate = current + word;
    if (font.widthOfTextAtSize(candidate.trimEnd(), size) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current.trimEnd());
    current = "";
    let rest = word;
    while (font.widthOfTextAtSize(rest.trimEnd(), size) > maxWidth) {
      let cut = rest.length - 1;
      while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > maxWidth) cut -= 1;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    current = rest;
  }
  lines.push(current.trimEnd());
  return lines;
}

/**
 * Renders plain text to a PDF using the built-in Helvetica font. Only Latin
 * (WinAnsi) characters are supported; others are replaced by “?” and reported.
 */
export async function textToPdf(
  file: File,
  options: TextToPdfOptions,
  hooks: { signal?: AbortSignal } = {},
): Promise<OutputFile> {
  const raw = await file.text();
  if (!raw.trim()) throw new UserError("This text file is empty.");
  const doc = await PDFDocument.create();
  doc.setProducer("Convertly");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const supported = new Set(font.getCharacterSet());
  const { text, replaced } = toSupportedText(raw, supported);

  const [pw, ph] = PAGE_SIZES[options.pageSize];
  const margin = 54;
  const size = options.fontSize;
  const leading = size * 1.35;
  const maxWidth = pw - margin * 2;
  const linesPerPage = Math.max(1, Math.floor((ph - margin * 2) / leading));

  const lines = text.split("\n").flatMap((l) => wrapLine(l, maxWidth, font, size));
  for (let start = 0; start < lines.length; start += linesPerPage) {
    throwIfAborted(hooks.signal);
    const page = doc.addPage([pw, ph]);
    lines.slice(start, start + linesPerPage).forEach((line, i) => {
      if (line) page.drawText(line, { x: margin, y: ph - margin - size - i * leading, size, font });
    });
  }
  return {
    name: buildOutputName(file.name, { ext: "pdf" }),
    blob: pdfBlob(await doc.save()),
    mime: "application/pdf",
    note: replaced > 0 ? `${replaced} unsupported character(s) were replaced with “?”.` : undefined,
  };
}
