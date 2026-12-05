import { formatBytes } from "@/lib/format";
import { splitName } from "@/lib/filename";

/** Hard limits that apply to every tool. */
export const MAX_FILES = 50;
/** Decoded images above this many pixels are refused to protect device memory. */
export const MAX_PIXELS = 120_000_000;

export type FileKind = "png" | "jpeg" | "webp" | "avif" | "gif" | "bmp" | "pdf" | "text";

export interface AcceptRule {
  mimes: string[];
  exts: string[];
}

export interface ValidationRules {
  accept: AcceptRule;
  maxFileBytes: number;
}

export type ValidationResult = { ok: true } | { ok: false; reason: string };

const startsWith = (bytes: Uint8Array, sig: number[], offset = 0): boolean =>
  sig.every((b, i) => bytes[offset + i] === b);

/** Identifies a file by its leading bytes (magic numbers), ignoring name and MIME. */
export function sniffKind(head: Uint8Array): FileKind | null {
  if (head.length < 4) return null;
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (startsWith(head, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(head, [0x47, 0x49, 0x46, 0x38])) return "gif";
  if (startsWith(head, [0x42, 0x4d])) return "bmp";
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46])) return "pdf"; // %PDF
  if (startsWith(head, [0x52, 0x49, 0x46, 0x46]) && startsWith(head, [0x57, 0x45, 0x42, 0x50], 8))
    return "webp";
  if (startsWith(head, [0x66, 0x74, 0x79, 0x70], 4)) {
    const brand = String.fromCharCode(...head.slice(8, 12));
    if (brand === "avif" || brand === "avis") return "avif";
  }
  return null;
}

const KIND_FOR_EXT: Record<string, FileKind> = {
  png: "png",
  jpg: "jpeg",
  jpeg: "jpeg",
  webp: "webp",
  avif: "avif",
  gif: "gif",
  bmp: "bmp",
  pdf: "pdf",
  txt: "text",
  md: "text",
  markdown: "text",
};

/** Validates name/type/size synchronously (cheap, safe to run on drop). */
export function validateFile(
  file: Pick<File, "name" | "size" | "type">,
  rules: ValidationRules,
): ValidationResult {
  if (file.size === 0) return { ok: false, reason: "This file is empty." };
  if (file.size > rules.maxFileBytes) {
    return {
      ok: false,
      reason: `File is too large (${formatBytes(file.size)}). The limit is ${formatBytes(rules.maxFileBytes)}.`,
    };
  }
  const { ext } = splitName(file.name);
  const mime = (file.type || "").toLowerCase();
  const extOk = rules.accept.exts.includes(ext);
  const mimeOk = mime !== "" && rules.accept.mimes.includes(mime);
  if (!extOk && !mimeOk) {
    return {
      ok: false,
      reason: `Unsupported file type${ext ? ` “.${ext}”` : ""}. Accepted: ${rules.accept.exts
        .map((e) => `.${e}`)
        .join(", ")}.`,
    };
  }
  return { ok: true };
}

/**
 * Deeper check: confirms the file's real content matches what the tool accepts.
 * This stops e.g. a renamed executable from being fed to a decoder.
 * Text files have no signature, so they are only checked for NUL bytes.
 */
export async function validateContent(
  file: Blob & { name: string },
  rules: ValidationRules,
): Promise<ValidationResult> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const acceptedKinds = new Set(
    rules.accept.exts.map((e) => KIND_FOR_EXT[e]).filter((k): k is FileKind => Boolean(k)),
  );
  if (acceptedKinds.has("text") && acceptedKinds.size === 1) {
    const sample = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
    if (sample.includes(0)) {
      return { ok: false, reason: "This doesn’t look like a plain-text file." };
    }
    return { ok: true };
  }
  const kind = sniffKind(head);
  if (!kind || !acceptedKinds.has(kind)) {
    return {
      ok: false,
      reason: "The file’s contents don’t match its extension, or the format isn’t supported.",
    };
  }
  return { ok: true };
}
