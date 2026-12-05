import { PDFDocument } from "pdf-lib";
import { UserError } from "@/lib/errors";

/** Loads a PDF with pdf-lib and turns library errors into friendly messages. */
export async function loadPdf(file: Blob & { name?: string }): Promise<PDFDocument> {
  const label = file.name ? `“${file.name}”` : "This PDF";
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    return await PDFDocument.load(bytes, { ignoreEncryption: false, updateMetadata: false });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "";
    if (/encrypted/i.test(message)) {
      throw new UserError(`${label} is password-protected. Remove the password and try again.`, {
        cause,
      });
    }
    throw new UserError(`${label} couldn’t be read. It may be damaged or not a valid PDF.`, {
      cause,
    });
  }
}

export function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
