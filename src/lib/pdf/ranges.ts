import { UserError } from "@/lib/errors";

/**
 * Parses a page selection such as `1-3, 5, 8-10` into 1-based page groups.
 * Each comma-separated part becomes one group: `[[1,2,3],[5],[8,9,10]]`.
 * `end` (or `last`) refers to the final page, e.g. `5-end`.
 */
export function parsePageRanges(input: string, pageCount: number): number[][] {
  const text = input.trim().toLowerCase();
  if (!text) throw new UserError("Enter the pages you want, for example 1-3, 5, 8-10.");
  if (!Number.isInteger(pageCount) || pageCount < 1) {
    throw new UserError("This PDF has no pages.");
  }

  const toPage = (token: string): number => {
    const t = token.trim();
    if (t === "end" || t === "last") return pageCount;
    if (!/^\d+$/.test(t)) {
      throw new UserError(`“${token.trim()}” isn’t a valid page number.`);
    }
    return Number(t);
  };

  const groups: number[][] = [];
  for (const part of text.split(",")) {
    if (!part.trim()) continue;
    const bounds = part.split("-");
    if (bounds.length > 2) throw new UserError(`“${part.trim()}” isn’t a valid range.`);
    const start = toPage(bounds[0]);
    const end = bounds.length === 2 ? toPage(bounds[1]) : start;
    if (start < 1 || end < 1 || start > pageCount || end > pageCount) {
      throw new UserError(`Pages must be between 1 and ${pageCount}.`);
    }
    if (start > end) {
      throw new UserError(`The range “${part.trim()}” goes backwards. Use ${end}-${start}.`);
    }
    const pages: number[] = [];
    for (let p = start; p <= end; p += 1) pages.push(p);
    groups.push(pages);
  }
  if (groups.length === 0) throw new UserError("Enter the pages you want, for example 1-3, 5, 8-10.");
  return groups;
}

/** Flattens groups into a sorted list of unique pages. */
export function flattenPages(groups: number[][]): number[] {
  return [...new Set(groups.flat())].sort((a, b) => a - b);
}

/** Label for a group, used in output file names: `3` or `3-5`. */
export function groupLabel(pages: number[]): string {
  return pages.length === 1 ? String(pages[0]) : `${pages[0]}-${pages[pages.length - 1]}`;
}
