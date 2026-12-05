import { zip as fflateZip, type Zippable } from "fflate";
import { dedupeNames, sanitizeBaseName, splitName } from "@/lib/filename";
import type { OutputFile } from "@/lib/tools/types";

/**
 * Bundles outputs into a ZIP entirely in the browser (fflate, in a worker).
 * Entries are stored without compression because images and PDFs are already
 * compressed; this keeps "Download all" fast even for large batches.
 */
export async function createZip(files: Pick<OutputFile, "name" | "blob">[]): Promise<Blob> {
  const safe = files.map(({ name }) => {
    const { base, ext } = splitName(name);
    return ext ? `${sanitizeBaseName(base)}.${ext}` : sanitizeBaseName(base);
  });
  const names = dedupeNames(safe);
  const entries: Zippable = {};
  for (let i = 0; i < files.length; i += 1) {
    entries[names[i]] = [new Uint8Array(await files[i].blob.arrayBuffer()), { level: 0 }];
  }
  const data = await new Promise<Uint8Array>((resolve, reject) => {
    fflateZip(entries, (err, out) => (err ? reject(err) : resolve(out)));
  });
  return new Blob([data as BlobPart], { type: "application/zip" });
}
