import { describe, expect, it } from "vitest";
import { initialJobState, runJobs, type JobState } from "@/lib/engine";
import { UserError } from "@/lib/errors";
import type { OutputFile } from "@/lib/tools/types";

const out = (name: string): OutputFile => ({ name, blob: new Blob(["x"]), mime: "text/plain" });
const job = (id: string) => ({ id, files: [new File(["x"], `${id}.txt`)] });

function collector() {
  const state: Record<string, JobState> = {};
  const history: string[] = [];
  return {
    state,
    history,
    onUpdate: (id: string, patch: Partial<JobState>) => {
      state[id] = { ...(state[id] ?? initialJobState()), ...patch };
      if (patch.status) history.push(`${id}:${patch.status}`);
    },
  };
}

describe("runJobs", () => {
  it("processes every job and stores outputs", async () => {
    const c = collector();
    await runJobs({
      jobs: [job("a"), job("b")],
      concurrency: 1,
      signal: new AbortController().signal,
      run: async (files) => [out(files[0].name)],
      onUpdate: c.onUpdate,
    });
    expect(c.state.a.status).toBe("done");
    expect(c.state.b.outputs[0].name).toBe("b.txt");
    expect(c.history).toEqual(["a:processing", "a:done", "b:processing", "b:done"]);
  });

  it("isolates failures and shows the user-facing message", async () => {
    const c = collector();
    await runJobs({
      jobs: [job("a"), job("b"), job("c")],
      concurrency: 2,
      signal: new AbortController().signal,
      run: async (files) => {
        if (files[0].name === "b.txt") throw new UserError("bad file");
        return [out("ok")];
      },
      onUpdate: c.onUpdate,
    });
    expect(c.state.a.status).toBe("done");
    expect(c.state.b).toMatchObject({ status: "error", error: "bad file" });
    expect(c.state.c.status).toBe("done");
  });

  it("hides internal error details behind a generic message", async () => {
    const c = collector();
    await runJobs({
      jobs: [job("a")],
      concurrency: 1,
      signal: new AbortController().signal,
      run: async () => {
        throw new Error("secret stack detail");
      },
      onUpdate: c.onUpdate,
    });
    expect(c.state.a.status).toBe("error");
    expect(c.state.a.error).not.toMatch(/secret/);
  });

  it("respects the concurrency limit", async () => {
    let active = 0;
    let peak = 0;
    const c = collector();
    await runJobs({
      jobs: ["a", "b", "c", "d", "e"].map(job),
      concurrency: 2,
      signal: new AbortController().signal,
      run: async () => {
        active += 1;
        peak = Math.max(peak, active);
        await new Promise((r) => setTimeout(r, 5));
        active -= 1;
        return [out("x")];
      },
      onUpdate: c.onUpdate,
    });
    expect(peak).toBe(2);
  });

  it("cancels: in-flight job and queued jobs become cancelled", async () => {
    const controller = new AbortController();
    const c = collector();
    await runJobs({
      jobs: [job("a"), job("b"), job("c")],
      concurrency: 1,
      signal: controller.signal,
      run: async (_files, ctx) => {
        controller.abort();
        ctx.signal.throwIfAborted();
        return [out("x")];
      },
      onUpdate: c.onUpdate,
    });
    expect(c.state.a.status).toBe("cancelled");
    expect(c.state.b.status).toBe("cancelled");
    expect(c.state.c.status).toBe("cancelled");
  });

  it("clamps reported progress", async () => {
    const c = collector();
    const seen: number[] = [];
    await runJobs({
      jobs: [job("a")],
      concurrency: 1,
      signal: new AbortController().signal,
      run: async (_f, ctx) => {
        ctx.onProgress(-1);
        ctx.onProgress(0.5);
        ctx.onProgress(7);
        return [out("x")];
      },
      onUpdate: (id, patch) => {
        if (patch.progress !== undefined && patch.status === undefined) seen.push(patch.progress);
        c.onUpdate(id, patch);
      },
    });
    expect(seen).toEqual([0, 0.5, 1]);
  });
});
