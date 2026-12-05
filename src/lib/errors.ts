/** An error whose message is safe and helpful to show directly to the user. */
export class UserError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "UserError";
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

/** Throws an AbortError when the signal has been aborted. */
export function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
}

/** Converts any thrown value into a message that is appropriate for the UI. */
export function toUserMessage(error: unknown): string {
  if (error instanceof UserError) return error.message;
  if (isAbortError(error)) return "Cancelled";
  if (error instanceof Error) {
    if (/encrypted|password/i.test(error.message)) {
      return "This PDF is password-protected. Remove the password and try again.";
    }
    if (/out of memory|allocation|Array buffer allocation/i.test(error.message)) {
      return "Your device ran out of memory. Try a smaller file or fewer files at once.";
    }
  }
  return "Something went wrong while processing this file. It may be corrupted or unsupported.";
}
