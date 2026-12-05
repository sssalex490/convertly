import { describe, expect, it } from "vitest";
import { sniffKind, validateContent, validateFile } from "@/lib/validation";

const rules = {
  accept: { mimes: ["image/png", "image/jpeg"], exts: ["png", "jpg", "jpeg"] },
  maxFileBytes: 1000,
};
const file = (name: string, size: number, type = "") => ({ name, size, type });

describe("validateFile", () => {
  it("accepts by extension or MIME type", () => {
    expect(validateFile(file("a.png", 10, "image/png"), rules)).toEqual({ ok: true });
    expect(validateFile(file("a.JPG", 10), rules)).toEqual({ ok: true });
    expect(validateFile(file("noext", 10, "image/jpeg"), rules)).toEqual({ ok: true });
  });
  it("rejects unsupported types with a helpful message", () => {
    const r = validateFile(file("a.exe", 10, "application/x-msdownload"), rules);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/Unsupported file type/);
  });
  it("rejects empty and oversized files", () => {
    expect(validateFile(file("a.png", 0), rules)).toMatchObject({ ok: false });
    const big = validateFile(file("a.png", 5000), rules);
    expect(big.ok).toBe(false);
    if (!big.ok) expect(big.reason).toMatch(/too large/);
  });
});

const blobOf = (bytes: number[], name: string) =>
  Object.assign(new Blob([new Uint8Array(bytes)]), { name });

describe("sniffKind", () => {
  it("recognises common signatures", () => {
    expect(sniffKind(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(sniffKind(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(sniffKind(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).toBe("pdf");
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(sniffKind(webp)).toBe("webp");
    const avif = new Uint8Array([0, 0, 0, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66]);
    expect(sniffKind(avif)).toBe("avif");
  });
  it("returns null for unknown data", () => {
    expect(sniffKind(new Uint8Array([1, 2, 3, 4, 5]))).toBeNull();
    expect(sniffKind(new Uint8Array([1]))).toBeNull();
  });
});

describe("validateContent", () => {
  it("accepts matching content", async () => {
    const png = blobOf([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0], "a.png");
    expect(await validateContent(png, rules)).toEqual({ ok: true });
  });
  it("rejects a renamed file whose content isn't an accepted type", async () => {
    const fake = blobOf([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00], "evil.png"); // "MZ" executable
    expect(await validateContent(fake, rules)).toMatchObject({ ok: false });
  });
  it("rejects a PDF where only images are accepted", async () => {
    const pdf = blobOf([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31], "a.png");
    expect(await validateContent(pdf, rules)).toMatchObject({ ok: false });
  });
  it("checks text files for binary content", async () => {
    const textRules = { accept: { mimes: [], exts: ["txt", "md"] }, maxFileBytes: 1000 };
    expect(await validateContent(blobOf([104, 105, 10], "a.txt"), textRules)).toEqual({ ok: true });
    expect(await validateContent(blobOf([104, 0, 105], "a.txt"), textRules)).toMatchObject({ ok: false });
  });
});
