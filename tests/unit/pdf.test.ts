import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { mergePdfs } from "@/lib/pdf/merge";
import { splitPdf } from "@/lib/pdf/split";
import { readJpegOrientation } from "@/lib/pdf/from-images";
import { imagesToPdf } from "@/lib/pdf/from-images";
import { textToPdf, toSupportedText, wrapLine } from "@/lib/pdf/from-text";
import { StandardFonts } from "pdf-lib";

async function makePdf(pages: number, name = "doc.pdf"): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) doc.addPage([200 + i, 300]);
  const bytes = await doc.save();
  return new File([bytes as BlobPart], name, { type: "application/pdf" });
}

async function pageCount(blob: Blob): Promise<number> {
  return (await PDFDocument.load(await blob.arrayBuffer())).getPageCount();
}

describe("mergePdfs", () => {
  it("merges documents in order", async () => {
    const out = await mergePdfs([await makePdf(2, "a.pdf"), await makePdf(3, "b.pdf")]);
    expect(out.name).toBe("merged.pdf");
    expect(out.mime).toBe("application/pdf");
    const merged = await PDFDocument.load(await out.blob.arrayBuffer());
    expect(merged.getPageCount()).toBe(5);
    // First doc's pages are 200/201 wide; second's start again at 200 — order check on the 3rd page.
    expect(merged.getPage(1).getWidth()).toBe(201);
    expect(merged.getPage(4).getWidth()).toBe(202);
  });
  it("needs at least two files", async () => {
    await expect(mergePdfs([await makePdf(1)])).rejects.toThrow(/at least two/);
  });
  it("reports an unreadable PDF clearly", async () => {
    const bad = new File([new Uint8Array([1, 2, 3, 4])], "broken.pdf", { type: "application/pdf" });
    await expect(mergePdfs([await makePdf(1), bad])).rejects.toThrow(/broken\.pdf.*couldn’t be read/);
  });
  it("can be cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      mergePdfs([await makePdf(1), await makePdf(1)], { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
  it("reports progress", async () => {
    const seen: number[] = [];
    await mergePdfs([await makePdf(1), await makePdf(1)], { onProgress: (f) => seen.push(f) });
    expect(seen).toEqual([0.5, 1]);
  });
});

describe("splitPdf", () => {
  it("splits every page into its own file with ordered names", async () => {
    const outs = await splitPdf(await makePdf(3, "report.pdf"), { mode: "every", ranges: "" });
    expect(outs.map((o) => o.name)).toEqual(["report-page-01.pdf", "report-page-02.pdf", "report-page-03.pdf"]);
    for (const o of outs) expect(await pageCount(o.blob)).toBe(1);
  });
  it("splits into ranges", async () => {
    const outs = await splitPdf(await makePdf(6, "x.pdf"), { mode: "ranges", ranges: "1-2, 4, 5-end" });
    expect(outs.map((o) => o.name)).toEqual(["x-pages-1-2.pdf", "x-pages-4.pdf", "x-pages-5-6.pdf"]);
    expect(await Promise.all(outs.map((o) => pageCount(o.blob)))).toEqual([2, 1, 2]);
  });
  it("extracts selected pages into one file", async () => {
    const outs = await splitPdf(await makePdf(5, "x.pdf"), { mode: "extract", ranges: "2, 4-5" });
    expect(outs).toHaveLength(1);
    expect(outs[0].name).toBe("x-extracted.pdf");
    expect(await pageCount(outs[0].blob)).toBe(3);
  });
  it("refuses to split a single-page document into pages", async () => {
    await expect(splitPdf(await makePdf(1), { mode: "every", ranges: "" })).rejects.toThrow(/only one page/);
  });
  it("validates ranges against the page count", async () => {
    await expect(splitPdf(await makePdf(2), { mode: "extract", ranges: "9" })).rejects.toThrow(/between 1 and 2/);
  });
});

// 1×1 pixel PNG
const PNG_1PX = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0),
);

describe("imagesToPdf", () => {
  it("creates one page per PNG image, using A4 portrait/landscape", async () => {
    const png = new File([PNG_1PX], "dot.png", { type: "image/png" });
    const out = await imagesToPdf([png, png], { pageSize: "a4", margin: "small" });
    expect(out.name).toBe("images.pdf");
    const doc = await PDFDocument.load(await out.blob.arrayBuffer());
    expect(doc.getPageCount()).toBe(2);
    expect(Math.round(doc.getPage(0).getWidth())).toBe(595);
  });
  it("uses the image size with 'fit'", async () => {
    const png = new File([PNG_1PX], "dot.png", { type: "image/png" });
    const out = await imagesToPdf([png], { pageSize: "fit", margin: "none" });
    const doc = await PDFDocument.load(await out.blob.arrayBuffer());
    expect(doc.getPage(0).getSize()).toEqual({ width: 1, height: 1 });
  });
  it("requires at least one image", async () => {
    await expect(imagesToPdf([], { pageSize: "a4", margin: "none" })).rejects.toThrow(/at least one/);
  });
});

describe("readJpegOrientation", () => {
  // Minimal JPEG with an EXIF APP1 segment holding orientation = 6 (big-endian TIFF).
  const exif = (orientation: number) =>
    Uint8Array.from([
      0xff, 0xd8, 0xff, 0xe1, 0x00, 0x1c, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // Exif\0\0
      0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, // TIFF header, IFD at 8
      0x00, 0x01, // 1 entry
      0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
      0xff, 0xd9,
    ]);
  it("reads the orientation tag", () => {
    expect(readJpegOrientation(exif(6))).toBe(6);
    expect(readJpegOrientation(exif(3))).toBe(3);
  });
  it("defaults to 1 for files without EXIF or non-JPEGs", () => {
    expect(readJpegOrientation(Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]))).toBe(1);
    expect(readJpegOrientation(Uint8Array.from([1, 2, 3, 4, 5]))).toBe(1);
  });
  it("ignores out-of-range values", () => {
    expect(readJpegOrientation(exif(9))).toBe(1);
  });
});

describe("text to PDF helpers", () => {
  it("replaces unsupported characters and counts them", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const supported = new Set(font.getCharacterSet());
    const { text, replaced } = toSupportedText("Café 日本\tok\r\nx", supported);
    expect(text).toBe("Café ??    ok\nx");
    expect(replaced).toBe(2);
  });
  it("wraps long lines and long words within the width", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const lines = wrapLine("the quick brown fox jumps over the lazy dog", 80, font, 12);
    expect(lines.length).toBeGreaterThan(2);
    for (const l of lines) expect(font.widthOfTextAtSize(l, 12)).toBeLessThanOrEqual(80);
    const word = wrapLine("x".repeat(200), 80, font, 12);
    expect(word.length).toBeGreaterThan(1);
    for (const l of word) expect(font.widthOfTextAtSize(l, 12)).toBeLessThanOrEqual(80);
    expect(wrapLine("", 80, font, 12)).toEqual([""]);
  });
  it("creates a multi-page PDF and reports replaced characters", async () => {
    const text = Array.from({ length: 200 }, (_, i) => `Line ${i} 日`).join("\n");
    const file = new File([text], "notes.txt", { type: "text/plain" });
    const out = await textToPdf(file, { pageSize: "a4", fontSize: 12 });
    expect(out.name).toBe("notes.pdf");
    expect(await pageCount(out.blob)).toBeGreaterThan(1);
    expect(out.note).toMatch(/200 unsupported/);
  });
  it("rejects empty files", async () => {
    const file = new File(["   \n"], "empty.txt", { type: "text/plain" });
    await expect(textToPdf(file, { pageSize: "a4", fontSize: 11 })).rejects.toThrow(/empty/);
  });
});
