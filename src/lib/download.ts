/** Triggers a browser download for a Blob without any network request. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke later so the browser has time to start the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
