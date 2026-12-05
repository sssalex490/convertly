import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { addFiles, makePdf, PNG_FILE, readDownload, startsWith } from "./helpers";

const JPEG = [0xff, 0xd8, 0xff];
const PNG = [0x89, 0x50, 0x4e, 0x47];
const ZIP = [0x50, 0x4b, 0x03, 0x04];
const PDF = [0x25, 0x50, 0x44, 0x46];

test.describe("image converter", () => {
  test("converts PNG to JPG and downloads a real JPEG", async ({ page }) => {
    await page.goto("/tools/image-converter");
    await addFiles(page, [PNG_FILE]);
    await expect(page.getByTestId("file-row")).toContainText("sample.png");

    await page.getByLabel("Convert to").selectOption("jpeg");
    await page.getByRole("button", { name: "Convert", exact: true }).click();

    const row = page.getByTestId("file-row");
    await expect(row).toHaveAttribute("data-status", "done", { timeout: 30_000 });
    await expect(row.getByTestId("after-size")).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      row.getByRole("button", { name: /Download sample\.jpg/ }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("sample.jpg");
    expect(startsWith(await readDownload(download), JPEG)).toBe(true);
  });

  test("batch converts and downloads everything as a ZIP", async ({ page }) => {
    await page.goto("/tools/image-converter");
    await addFiles(page, [
      PNG_FILE,
      { ...PNG_FILE, name: "second.png" },
      { ...PNG_FILE, name: "third.png" },
    ]);
    await page.getByLabel("Convert to").selectOption("webp");
    await page.getByRole("button", { name: "Convert 3 files" }).click();
    await expect(page.getByTestId("file-row").and(page.locator('[data-status="done"]'))).toHaveCount(3, {
      timeout: 45_000,
    });

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Download all as ZIP/ }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("convertly-image-converter.zip");
    expect(startsWith(await readDownload(download), ZIP)).toBe(true);
  });

  test("PNG to AVIF works (native or WebAssembly fallback)", async ({ page }) => {
    await page.goto("/tools/image-to-avif");
    await addFiles(page, [PNG_FILE]);
    await page.getByRole("button", { name: "Convert", exact: true }).click();
    const row = page.getByTestId("file-row");
    await expect(row).toHaveAttribute("data-status", "done", { timeout: 60_000 });
    const [download] = await Promise.all([page.waitForEvent("download"), row.getByRole("button", { name: /Download/ }).click()]);
    const buf = await readDownload(download);
    expect(buf.subarray(4, 8).toString()).toBe("ftyp");
    expect(buf.subarray(8, 12).toString()).toMatch(/avif|avis/);
  });

  test("rejects files of the wrong type with a clear message", async ({ page }) => {
    await page.goto("/tools/image-converter");
    await addFiles(page, [{ name: "notes.docx", mimeType: "application/msword", buffer: Buffer.from("hello") }]);
    await expect(page.getByRole("alert")).toContainText(/Unsupported file type/);
    await expect(page.getByTestId("file-row")).toHaveCount(0);
  });

  test("never contacts another origin while converting", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (!["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol.startsWith("http")) external.push(r.url());
    });
    let uploads = 0;
    page.on("request", (r) => {
      if (["POST", "PUT", "PATCH"].includes(r.method())) uploads += 1;
    });
    await page.goto("/tools/image-converter");
    await addFiles(page, [PNG_FILE]);
    await page.getByRole("button", { name: "Convert", exact: true }).click();
    await expect(page.getByTestId("file-row")).toHaveAttribute("data-status", "done", { timeout: 30_000 });
    expect(external).toEqual([]);
    expect(uploads).toBe(0);
  });
});

test("image compressor reports before and after sizes", async ({ page }) => {
  await page.goto("/tools/image-compressor");
  await addFiles(page, [PNG_FILE]);
  await page.getByLabel("Output format").selectOption("webp");
  await page.getByRole("button", { name: "Compress", exact: true }).click();
  const row = page.getByTestId("file-row");
  await expect(row).toHaveAttribute("data-status", "done", { timeout: 45_000 });
  await expect(row.getByTestId("after-size")).toBeVisible();
  await expect(row).toContainText(/smaller|larger/);
});

test("image resizer produces the requested size in the file name", async ({ page }) => {
  await page.goto("/tools/image-resizer");
  await addFiles(page, [PNG_FILE]);
  await page.getByLabel("Resize by").selectOption("fit");
  await page.getByLabel("Width (px)").fill("128");
  await page.getByRole("button", { name: "Resize", exact: true }).click();
  const row = page.getByTestId("file-row");
  await expect(row).toHaveAttribute("data-status", "done", { timeout: 30_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), row.getByRole("button", { name: /Download/ }).click()]);
  expect(download.suggestedFilename()).toBe("sample-128x128.png");
  expect(startsWith(await readDownload(download), PNG)).toBe(true);
});

test.describe("PDF tools", () => {
  test("merge: reorder and download a combined PDF", async ({ page }) => {
    await page.goto("/tools/pdf-merge");
    await addFiles(page, [await makePdf(1, "one.pdf"), await makePdf(2, "two.pdf")]);
    await expect(page.getByTestId("file-row")).toHaveCount(2);
    await page.getByRole("button", { name: "Move two.pdf up" }).click();
    await page.getByRole("button", { name: "Merge", exact: true }).click();
    await expect(page.getByTestId("combined-result")).toBeVisible({ timeout: 30_000 });

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Download merged\.pdf/ }).click(),
    ]);
    const buf = await readDownload(download);
    expect(startsWith(buf, PDF)).toBe(true);
    expect((await PDFDocument.load(buf)).getPageCount()).toBe(3);
  });

  test("split: every page into a ZIP", async ({ page }) => {
    await page.goto("/tools/pdf-split");
    await addFiles(page, [await makePdf(3, "report.pdf")]);
    await page.getByRole("button", { name: "Split", exact: true }).click();
    await expect(page.getByTestId("file-row")).toHaveAttribute("data-status", "done", { timeout: 30_000 });
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Download all as ZIP/ }).click(),
    ]);
    expect(startsWith(await readDownload(download), ZIP)).toBe(true);
  });

  test("split: invalid range shows an actionable error", async ({ page }) => {
    await page.goto("/tools/pdf-split");
    await addFiles(page, [await makePdf(2, "r.pdf")]);
    await page.getByLabel("Split mode").selectOption("extract");
    await page.getByLabel("Pages").fill("9");
    await page.getByRole("button", { name: "Split", exact: true }).click();
    await expect(page.getByTestId("file-row")).toHaveAttribute("data-status", "error", { timeout: 20_000 });
    await expect(page.getByTestId("file-row")).toContainText("between 1 and 2");
  });

  test("PDF to image renders a page to PNG", async ({ page }) => {
    await page.goto("/tools/pdf-to-image");
    await addFiles(page, [await makePdf(1, "slide.pdf")]);
    await page.getByRole("button", { name: "Convert", exact: true }).click();
    const row = page.getByTestId("file-row");
    await expect(row).toHaveAttribute("data-status", "done", { timeout: 60_000 });
    const [download] = await Promise.all([page.waitForEvent("download"), row.getByRole("button", { name: /Download/ }).click()]);
    expect(download.suggestedFilename()).toBe("slide-page-1.png");
    expect(startsWith(await readDownload(download), PNG)).toBe(true);
  });

  test("image to PDF combines images into one PDF", async ({ page }) => {
    await page.goto("/tools/image-to-pdf");
    await addFiles(page, [PNG_FILE, { ...PNG_FILE, name: "b.png" }]);
    await page.getByRole("button", { name: "Create PDF", exact: true }).click();
    await expect(page.getByTestId("combined-result")).toBeVisible({ timeout: 30_000 });
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Download images\.pdf/ }).click(),
    ]);
    const buf = await readDownload(download);
    expect((await PDFDocument.load(buf)).getPageCount()).toBe(2);
  });

  test("PDF to text extracts the text layer", async ({ page }) => {
    await page.goto("/tools/pdf-to-text");
    await addFiles(page, [await makePdf(2, "words.pdf")]);
    await page.getByRole("button", { name: "Extract", exact: true }).click();
    const row = page.getByTestId("file-row");
    await expect(row).toHaveAttribute("data-status", "done", { timeout: 45_000 });
    const [download] = await Promise.all([page.waitForEvent("download"), row.getByRole("button", { name: /Download/ }).click()]);
    const text = (await readDownload(download)).toString("utf8");
    expect(text).toContain("Page 1");
    expect(text).toContain("Page 2");
  });
});

test("text to PDF", async ({ page }) => {
  await page.goto("/tools/text-to-pdf");
  await addFiles(page, [{ name: "hello.txt", mimeType: "text/plain", buffer: Buffer.from("Hello Convertly\nSecond line") }]);
  await page.getByRole("button", { name: "Convert", exact: true }).click();
  const row = page.getByTestId("file-row");
  await expect(row).toHaveAttribute("data-status", "done", { timeout: 30_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), row.getByRole("button", { name: /Download/ }).click()]);
  expect(startsWith(await readDownload(download), PDF)).toBe(true);
});
