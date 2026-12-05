import { describe, expect, it } from "vitest";
import { formatBytes, pad, percentChange } from "@/lib/format";

describe("formatBytes", () => {
  it("formats across units", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MB");
    expect(formatBytes(150 * 1024 * 1024)).toBe("150 MB");
    expect(formatBytes(3 * 1024 ** 3)).toBe("3 GB");
  });
  it("is safe for invalid input", () => {
    expect(formatBytes(-1)).toBe("—");
    expect(formatBytes(Number.NaN)).toBe("—");
  });
});

describe("percentChange", () => {
  it("is negative when smaller", () => {
    expect(percentChange(1000, 250)).toBe(-75);
    expect(percentChange(1000, 1200)).toBe(20);
  });
  it("guards against division by zero", () => {
    expect(percentChange(0, 100)).toBe(0);
  });
});

describe("pad", () => {
  it("pads to the width of the maximum", () => {
    expect(pad(3, 9)).toBe("03");
    expect(pad(3, 120)).toBe("003");
  });
});
