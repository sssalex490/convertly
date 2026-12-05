import { describe, expect, it } from "vitest";
import { buildOutputName, dedupeNames, sanitizeBaseName, splitName } from "@/lib/filename";

describe("splitName", () => {
  it("splits base and lower-cased extension", () => {
    expect(splitName("Photo.JPG")).toEqual({ base: "Photo", ext: "jpg" });
    expect(splitName("archive.tar.gz")).toEqual({ base: "archive.tar", ext: "gz" });
  });
  it("handles names without a usable extension", () => {
    expect(splitName("README")).toEqual({ base: "README", ext: "" });
    expect(splitName(".hidden")).toEqual({ base: ".hidden", ext: "" });
    expect(splitName("trailing.")).toEqual({ base: "trailing.", ext: "" });
  });
  it("ignores directory components", () => {
    expect(splitName("C:\\Users\\me\\pic.png")).toEqual({ base: "pic", ext: "png" });
  });
});

describe("sanitizeBaseName", () => {
  it("strips path traversal", () => {
    expect(sanitizeBaseName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeBaseName("..\\..\\boot")).toBe("boot");
  });
  it("removes characters reserved on Windows and control characters", () => {
    expect(sanitizeBaseName('a<b>c:d"e|f?g*h')).toBe("abcdefgh");
    expect(sanitizeBaseName("bad\u0000name\u001f")).toBe("badname");
  });
  it("removes bidi override characters used for spoofing", () => {
    expect(sanitizeBaseName("invoice\u202egpj.exe")).toBe("invoicegpj.exe");
  });
  it("removes leading dots and trailing dots/spaces", () => {
    expect(sanitizeBaseName("...secret.")).toBe("secret");
    expect(sanitizeBaseName("  name  ")).toBe("name");
  });
  it("protects Windows reserved device names", () => {
    expect(sanitizeBaseName("CON")).toBe("CON_");
    expect(sanitizeBaseName("lpt1")).toBe("lpt1_");
  });
  it("falls back when nothing is left", () => {
    expect(sanitizeBaseName("")).toBe("file");
    expect(sanitizeBaseName("???")).toBe("file");
    expect(sanitizeBaseName("...", "image")).toBe("image");
  });
  it("limits very long names", () => {
    expect(sanitizeBaseName("a".repeat(500)).length).toBe(100);
  });
  it("keeps unicode letters", () => {
    expect(sanitizeBaseName("写真 café")).toBe("写真 café");
  });
});

describe("buildOutputName", () => {
  it("replaces the extension and adds an optional suffix", () => {
    expect(buildOutputName("holiday photo.PNG", { ext: "webp" })).toBe("holiday photo.webp");
    expect(buildOutputName("scan.pdf", { ext: ".png", suffix: "-page-01" })).toBe("scan-page-01.png");
  });
  it("sanitizes hostile input names", () => {
    expect(buildOutputName("../../x/evil:name.png", { ext: "jpg" })).toBe("evilname.jpg");
  });
  it("sanitizes the extension too", () => {
    expect(buildOutputName("a.png", { ext: "j/p g" })).toBe("a.jpg");
  });
});

describe("dedupeNames", () => {
  it("leaves unique names alone", () => {
    expect(dedupeNames(["a.png", "b.png"])).toEqual(["a.png", "b.png"]);
  });
  it("numbers duplicates, case-insensitively, keeping the extension", () => {
    expect(dedupeNames(["a.png", "A.png", "a.png"])).toEqual(["a.png", "A (2).png", "a (3).png"]);
  });
  it("never produces duplicates even when a numbered name already exists", () => {
    const out = dedupeNames(["a.png", "a.png", "a (2).png"]);
    expect(new Set(out.map((n) => n.toLowerCase())).size).toBe(3);
  });
});
