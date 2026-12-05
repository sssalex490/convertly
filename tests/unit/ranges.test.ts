import { describe, expect, it } from "vitest";
import { flattenPages, groupLabel, parsePageRanges } from "@/lib/pdf/ranges";

describe("parsePageRanges", () => {
  it("parses single pages and ranges into groups", () => {
    expect(parsePageRanges("1-3, 5, 8-10", 10)).toEqual([[1, 2, 3], [5], [8, 9, 10]]);
  });
  it("supports end / last keywords and whitespace/case", () => {
    expect(parsePageRanges(" 3 - END ", 5)).toEqual([[3, 4, 5]]);
    expect(parsePageRanges("last", 4)).toEqual([[4]]);
  });
  it("ignores empty segments", () => {
    expect(parsePageRanges("1,,2,", 3)).toEqual([[1], [2]]);
  });
  it("rejects bad input with friendly messages", () => {
    expect(() => parsePageRanges("", 5)).toThrow(/Enter the pages/);
    expect(() => parsePageRanges("abc", 5)).toThrow(/valid page number/);
    expect(() => parsePageRanges("0", 5)).toThrow(/between 1 and 5/);
    expect(() => parsePageRanges("2-9", 5)).toThrow(/between 1 and 5/);
    expect(() => parsePageRanges("4-2", 5)).toThrow(/backwards/);
    expect(() => parsePageRanges("1-2-3", 5)).toThrow(/valid range/);
    expect(() => parsePageRanges("1", 0)).toThrow(/no pages/);
  });
});

describe("helpers", () => {
  it("flattens to sorted unique pages", () => {
    expect(flattenPages([[5, 6], [1, 2], [2, 3]])).toEqual([1, 2, 3, 5, 6]);
  });
  it("labels groups", () => {
    expect(groupLabel([4])).toBe("4");
    expect(groupLabel([4, 5, 6])).toBe("4-6");
  });
});
