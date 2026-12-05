"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { initialJobState, runJobs, type JobState } from "@/lib/engine";
import { MAX_FILES, validateContent, validateFile } from "@/lib/validation";
import type { OutputFile, Runner, Settings, ToolMeta } from "@/lib/tools/types";

export interface QueueItem {
  id: string;
  file: File;
}

export interface Rejection {
  name: string;
  reason: string;
}

const COMBINED = "combined";
let counter = 0;
const nextId = () => `f${Date.now().toString(36)}${(counter++).toString(36)}`;

export function useProcessor(meta: ToolMeta, runner: Runner) {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [jobs, setJobs] = useState<Record<string, JobState>>({});
  const [rejections, setRejections] = useState<Rejection[]>([]);
  const [running, setRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const runnerRef = useRef(runner);
  useEffect(() => {
    runnerRef.current = runner;
  }, [runner]);

  // Cancel any in-flight work when the tool page is left.
  useEffect(() => () => abortRef.current?.abort(), []);

  const addFiles = useCallback(
    async (incoming: File[]) => {
      const rules = { accept: meta.accept, maxFileBytes: meta.maxFileBytes };
      const accepted: QueueItem[] = [];
      const rejected: Rejection[] = [];
      let room = MAX_FILES - items.length;
      for (const file of incoming) {
        const basic = validateFile(file, rules);
        if (!basic.ok) {
          rejected.push({ name: file.name, reason: basic.reason });
          continue;
        }
        const deep = await validateContent(file, rules);
        if (!deep.ok) {
          rejected.push({ name: file.name, reason: deep.reason });
          continue;
        }
        if (room <= 0) {
          rejected.push({ name: file.name, reason: `You can add up to ${MAX_FILES} files at a time.` });
          continue;
        }
        room -= 1;
        accepted.push({ id: nextId(), file });
      }
      setRejections(rejected);
      if (accepted.length > 0) {
        setItems((prev) => [...prev, ...accepted]);
        // New input invalidates earlier combined output.
        setJobs((prev) => {
          if (meta.mode !== "combine") return prev;
          const { [COMBINED]: _drop, ...rest } = prev;
          void _drop;
          return rest;
        });
      }
    },
    [items.length, meta.accept, meta.maxFileBytes, meta.mode],
  );

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setJobs((prev) => {
      const { [id]: _a, [COMBINED]: _b, ...rest } = prev;
      void _a;
      void _b;
      return rest;
    });
  }, []);

  const moveItem = useCallback((id: string, direction: -1 | 1) => {
    setItems((prev) => {
      const index = prev.findIndex((i) => i.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    setJobs((prev) => {
      const { [COMBINED]: _drop, ...rest } = prev;
      void _drop;
      return rest;
    });
  }, []);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setItems([]);
    setJobs({});
    setRejections([]);
  }, []);

  const start = useCallback(
    async (settings: Settings, only?: string[]) => {
      if (running) return;
      const targets =
        meta.mode === "combine"
          ? [{ id: COMBINED, files: items.map((i) => i.file) }]
          : items
              .filter((i) => (only ? only.includes(i.id) : jobs[i.id]?.status !== "done"))
              .map((i) => ({ id: i.id, files: [i.file] }));
      if (targets.length === 0) return;

      const controller = new AbortController();
      abortRef.current = controller;
      setRunning(true);
      setJobs((prev) => {
        const next = { ...prev };
        for (const t of targets) next[t.id] = initialJobState();
        return next;
      });
      try {
        await runJobs({
          jobs: targets,
          run: (files, ctx) => runnerRef.current(files, settings, ctx),
          concurrency: meta.concurrency,
          signal: controller.signal,
          onUpdate: (id, patch) =>
            setJobs((prev) => ({ ...prev, [id]: { ...(prev[id] ?? initialJobState()), ...patch } })),
        });
      } finally {
        setRunning(false);
        abortRef.current = null;
      }
    },
    [items, jobs, meta.concurrency, meta.mode, running],
  );

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const outputs: OutputFile[] = useMemo(
    () =>
      meta.mode === "combine"
        ? (jobs[COMBINED]?.outputs ?? [])
        : items.flatMap((i) => jobs[i.id]?.outputs ?? []),
    [items, jobs, meta.mode],
  );

  const inputBytes = useMemo(() => items.reduce((n, i) => n + i.file.size, 0), [items]);
  const outputBytes = useMemo(() => outputs.reduce((n, o) => n + o.blob.size, 0), [outputs]);

  return {
    items,
    jobs,
    combined: jobs[COMBINED],
    rejections,
    running,
    outputs,
    inputBytes,
    outputBytes,
    addFiles,
    removeItem,
    moveItem,
    clear,
    start,
    cancel,
    dismissRejections: () => setRejections([]),
  };
}
