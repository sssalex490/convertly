const MAX_BASE_LENGTH = 100;
const RESERVED_WINDOWS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

export interface SplitName {
  base: string;
  /** Lower-cased extension without the dot, or an empty string. */
  ext: string;
}

export function splitName(name: string): SplitName {
  const clean = name.split(/[\\/]/).pop() ?? name;
  const dot = clean.lastIndexOf(".");
  if (dot <= 0 || dot === clean.length - 1) return { base: clean, ext: "" };
  return { base: clean.slice(0, dot), ext: clean.slice(dot + 1).toLowerCase() };
}

/**
 * Turns an arbitrary user-supplied name into something that is safe to use as a
 * download filename on every major OS. It never throws and never returns an
 * empty string.
 *
 * - strips directory components (path traversal)
 * - removes control characters and characters reserved on Windows
 * - removes leading dots (hidden files) and trailing dots/spaces
 * - avoids Windows reserved device names (CON, NUL, ...)
 * - limits the length of the base name
 */
export function sanitizeBaseName(input: string, fallback = "file"): string {
  let name = (input ?? "").normalize("NFC");
  name = name.split(/[\\/]/).pop() ?? "";
  name = name.replace(/[\u0000-\u001f\u007f<>:"|?*\u202a-\u202e\u2066-\u2069]/g, "");
  name = name.replace(/\s+/g, " ").trim();
  name = name.replace(/^\.+/, "").replace(/[. ]+$/, "");
  if (name.length > MAX_BASE_LENGTH) name = name.slice(0, MAX_BASE_LENGTH).trim();
  if (!name || RESERVED_WINDOWS.test(name)) name = name ? `${name}_` : fallback;
  return name || fallback;
}

/** Builds a safe output filename: `<sanitized base><suffix>.<ext>`. */
export function buildOutputName(
  inputName: string,
  options: { ext: string; suffix?: string; fallback?: string },
): string {
  const { base } = splitName(inputName);
  const safeBase = sanitizeBaseName(base, options.fallback ?? "file");
  const ext = options.ext.replace(/^\./, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${safeBase}${options.suffix ?? ""}.${ext || "bin"}`;
}

/** Makes every name unique (case-insensitively) by appending ` (2)`, ` (3)`, ... */
export function dedupeNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const key = name.toLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count === 1) return name;
    const { base, ext } = splitName(name);
    const candidate = ext ? `${base} (${count}).${ext}` : `${name} (${count})`;
    // Extremely unlikely collision with a literal "name (2)" input.
    if (seen.has(candidate.toLowerCase())) return dedupeNames([candidate, candidate])[1];
    seen.set(candidate.toLowerCase(), 1);
    return candidate;
  });
}
