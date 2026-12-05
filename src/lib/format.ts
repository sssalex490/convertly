const UNITS = ["B", "KB", "MB", "GB"] as const;

/** Human-readable file size using 1024-based units, e.g. `1.5 MB`. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${Number(value.toFixed(digits))} ${UNITS[unit]}`;
}

/**
 * Percentage change from `before` to `after`, rounded to a whole number.
 * Negative means the file got smaller.
 */
export function percentChange(before: number, after: number): number {
  if (before <= 0) return 0;
  return Math.round(((after - before) / before) * 100);
}

/** Zero-padded page/index number, e.g. `pad(3, 12)` -> `03`. */
export function pad(value: number, max: number): string {
  const width = Math.max(2, String(max).length);
  return String(value).padStart(width, "0");
}
