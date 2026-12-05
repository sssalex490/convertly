/** Serializes JSON-LD safely for embedding in a <script> tag (escapes `<`). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
