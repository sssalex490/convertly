import { describe, expect, it } from "vitest";
import { computeTargetSize } from "@/lib/image/resize";

const base = { srcWidth: 2000, srcHeight: 1000, allowUpscale: false };

describe("computeTargetSize", () => {
  it("scales by percentage", () => {
    expect(computeTargetSize({ ...base, mode: "percent", percent: 50 })).toEqual({ width: 1000, height: 500 });
  });
  it("never goes below one pixel", () => {
    expect(computeTargetSize({ ...base, srcWidth: 10, srcHeight: 10, mode: "percent", percent: 1 })).toEqual({
      width: 1,
      height: 1,
    });
  });
  it("fits within a box while keeping the aspect ratio", () => {
    expect(computeTargetSize({ ...base, mode: "fit", width: 500, height: 500 })).toEqual({ width: 500, height: 250 });
    expect(computeTargetSize({ ...base, mode: "fit", width: 1000 })).toEqual({ width: 1000, height: 500 });
    expect(computeTargetSize({ ...base, mode: "fit", height: 100 })).toEqual({ width: 200, height: 100 });
  });
  it("supports exact sizes", () => {
    expect(computeTargetSize({ ...base, mode: "exact", width: 300, height: 300 })).toEqual({ width: 300, height: 300 });
  });
  it("requires inputs for fit and exact", () => {
    expect(() => computeTargetSize({ ...base, mode: "fit" })).toThrow(/width, a height/);
    expect(() => computeTargetSize({ ...base, mode: "exact", width: 100 })).toThrow(/both/);
  });
  it("does not upscale unless allowed", () => {
    expect(computeTargetSize({ ...base, mode: "percent", percent: 200 })).toEqual({ width: 2000, height: 1000 });
    expect(computeTargetSize({ ...base, mode: "fit", width: 4000 })).toEqual({ width: 2000, height: 1000 });
    expect(computeTargetSize({ ...base, mode: "percent", percent: 200, allowUpscale: true })).toEqual({
      width: 4000,
      height: 2000,
    });
  });
  it("rejects absurd output sizes", () => {
    expect(() =>
      computeTargetSize({ ...base, mode: "exact", width: 20000, height: 20000, allowUpscale: true }),
    ).toThrow(/too large/);
  });
});
