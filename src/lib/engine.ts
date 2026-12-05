import { isAbortError, toUserMessage } from "@/lib/errors";
import type { OutputFile, RunContext } from "@/lib/tools/types";

export type JobStatus = "queued" | "processing" | "done" | "error" | "cancelled";

export interface JobState {
  status: JobStatus;
  /** 0–1 */
  progress: number;
  outputs: OutputFile[];
  error?: string;
}

export interface JobInput {
  id: string;
  files: File[];
}

export const initialJobState = (): JobState => ({ status: "queued", progress: 0, outputs: [] });

export interface RunJobsOptions {
  jobs: JobInput[];
  run: (files: File[], ctx: RunContext) => Promise<OutputFile[]>;
  /** Number of jobs processed at the same time (>= 1). */
  concurrency: number;
  signal: AbortSignal;
  onUpdate: (id: string, patch: Partial<JobState>) => void;
}

/**
 * Runs jobs through a small worker pool.
 *
 * - Progress and status are reported through `onUpdate`.
 * - Aborting the signal stops starting new jobs; queued jobs become `cancelled`
 *   and the in-flight ones are expected to observe `ctx.signal`.
 * - A failing job never stops the others.
 */
export async function runJobs({
  jobs,
  run,
  concurrency,
  signal,
  onUpdate,
}: RunJobsOptions): Promise<void> {
  let next = 0;

  const worker = async (): Promise<void> => {
    while (next < jobs.length) {
      const job = jobs[next];
      next += 1;
      if (signal.aborted) {
        onUpdate(job.id, { status: "cancelled" });
        continue;
      }
      onUpdate(job.id, { status: "processing", progress: 0, error: undefined });
      try {
        const outputs = await run(job.files, {
          signal,
          onProgress: (fraction) =>
            onUpdate(job.id, { progress: Math.min(1, Math.max(0, fraction)) }),
        });
        if (signal.aborted) {
          onUpdate(job.id, { status: "cancelled", progress: 0 });
        } else {
          onUpdate(job.id, { status: "done", progress: 1, outputs });
        }
      } catch (error) {
        if (signal.aborted || isAbortError(error)) {
          onUpdate(job.id, { status: "cancelled", progress: 0 });
        } else {
          onUpdate(job.id, { status: "error", progress: 0, error: toUserMessage(error) });
        }
      }
    }
  };

  const size = Math.max(1, Math.min(concurrency, jobs.length));
  await Promise.all(Array.from({ length: size }, worker));
}
