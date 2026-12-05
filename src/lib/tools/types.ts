import type { AcceptRule } from "@/lib/validation";

export type SettingValue = string | number | boolean;
export type Settings = Record<string, SettingValue>;

export interface OutputFile {
  name: string;
  blob: Blob;
  mime: string;
  /** Optional human-readable remark, e.g. "Already optimized — kept original". */
  note?: string;
}

export interface RunContext {
  signal: AbortSignal;
  /** Report progress for the current job as a fraction between 0 and 1. */
  onProgress: (fraction: number) => void;
}

/** Processes the given files and returns the produced files. Runs in the browser. */
export type Runner = (files: File[], settings: Settings, ctx: RunContext) => Promise<OutputFile[]>;

interface FieldBase {
  key: string;
  label: string;
  help?: string;
  /** Only show this field when another setting has one of the given values. */
  showWhen?: { key: string; equals: SettingValue | SettingValue[] };
}

export type Field =
  | (FieldBase & { type: "select"; options: { value: string; label: string }[] })
  | (FieldBase & {
      type: "range";
      min: number;
      max: number;
      step: number;
      unit?: string;
    })
  | (FieldBase & { type: "number"; min: number; max: number; placeholder?: string })
  | (FieldBase & { type: "switch" })
  | (FieldBase & { type: "text"; placeholder?: string });

export type ToolCategory = "image" | "pdf" | "document";

export type IconName =
  | "refresh"
  | "minimize"
  | "scaling"
  | "merge"
  | "split"
  | "file-image"
  | "images"
  | "file-text"
  | "type";

/** Serializable description of a tool (safe to use from server components). */
export interface ToolMeta {
  slug: string;
  /** Which runner implements this tool; presets share a runner. */
  runner: string;
  name: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  icon: IconName;
  accept: AcceptRule;
  maxFileBytes: number;
  /** `each`: every file is processed on its own. `combine`: all files become one output. */
  mode: "each" | "combine";
  /** Minimum number of files needed to start (e.g. 2 for merge). */
  minFiles: number;
  /** Whether the order of files matters (shows reorder controls). */
  ordered?: boolean;
  concurrency: number;
  fields: Field[];
  defaults: Settings;
  howTo: string[];
  limitations: string[];
  faq: { q: string; a: string }[];
  keywords: string[];
}
