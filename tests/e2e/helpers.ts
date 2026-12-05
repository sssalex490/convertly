import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Download, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

/** A real 512×512 PNG shipped with the app. */
export const PNG_PATH = join(process.cwd(), "public", "icons", "icon-512.png");
export const PNG_FILE = { name: "sample.png", mimeType: "image/png", buffer: readFileSync(PNG_PATH) };

export async function makePdf(pages: number, name = "doc.pdf") {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) {
    const page = doc.addPage([300, 400]);
    page.drawText(`Page ${i + 1}`, { x: 50, y: 300, size: 30 });
  }
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

export async function addFiles(page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) {
  await page.getByTestId("file-input").setInputFiles(files);
}

export async function readDownload(download: Download): Promise<Buffer> {
  const path = await download.path();
  expect(path).toBeTruthy();
  return readFileSync(path);
}

export const startsWith = (buf: Buffer, bytes: number[]) => bytes.every((b, i) => buf[i] === b);
