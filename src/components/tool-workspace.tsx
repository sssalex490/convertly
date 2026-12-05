"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Archive, Download, Loader2, ShieldCheck, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Dropzone } from "@/components/dropzone";
import { FileRow } from "@/components/file-row";
import { SettingsForm } from "@/components/settings-form";
import { useProcessor } from "@/hooks/use-processor";
import { downloadBlob } from "@/lib/download";
import { formatBytes, percentChange } from "@/lib/format";
import { DEFAULT_SETTINGS, useSettings } from "@/lib/settings";
import { RUNNERS } from "@/lib/tools/runners";
import type { OutputFile, Runner, Settings, SettingValue, ToolMeta } from "@/lib/tools/types";
import { createZip } from "@/lib/zip";

const VERBS: Record<string, string> = {
  "convert-image": "Convert",
  "compress-image": "Compress",
  "resize-image": "Resize",
  "images-to-pdf": "Create PDF",
  "merge-pdf": "Merge",
  "split-pdf": "Split",
  "pdf-to-images": "Convert",
  "text-to-pdf": "Convert",
  "pdf-to-text": "Extract",
};

interface ToolWorkspaceProps {
  meta: ToolMeta;
  /** Override the runner (used by tests). */
  runner?: Runner;
}

export function ToolWorkspace({ meta, runner }: ToolWorkspaceProps) {
  const impl = runner ?? RUNNERS[meta.runner];
  const app = useSettings();
  const p = useProcessor(meta, impl);

  const [overrides, setOverrides] = useState<Settings>({});
  const settings = useMemo<Settings>(() => {
    const base: Settings = { ...meta.defaults };
    // A user-chosen starting quality applies to tools that expose a quality slider.
    if (app.defaultQuality !== DEFAULT_SETTINGS.defaultQuality && "quality" in base) {
      base.quality = app.defaultQuality;
    }
    return { ...base, ...overrides };
  }, [meta.defaults, app.defaultQuality, overrides]);

  const [zipping, setZipping] = useState(false);
  const verb = VERBS[meta.runner] ?? "Convert";
  const combine = meta.mode === "combine";
  const total = p.items.length;

  const statuses = p.items.map((i) => p.jobs[i.id]?.status);
  const doneCount = combine ? (p.combined?.status === "done" ? total : 0) : statuses.filter((s) => s === "done").length;
  const errorCount = combine ? (p.combined?.status === "error" ? 1 : 0) : statuses.filter((s) => s === "error").length;
  const pending = combine
    ? p.combined?.status !== "done"
    : p.items.some((i) => p.jobs[i.id]?.status !== "done");
  const overall = combine
    ? (p.combined?.progress ?? 0)
    : total === 0
      ? 0
      : p.items.reduce((n, i) => {
          const j = p.jobs[i.id];
          return n + (j?.status === "done" ? 1 : j?.status === "processing" ? j.progress : 0);
        }, 0) / total;

  const needsMore = total < meta.minFiles;
  const canStart = total > 0 && !needsMore && !p.running && pending;
  const progressText = p.running
    ? `Working… ${doneCount} of ${combine ? 1 : total} done`
    : errorCount > 0 && !combine
      ? `${doneCount} of ${total} done, ${errorCount} failed`
      : "";

  const downloadZip = async (files: OutputFile[], name: string) => {
    setZipping(true);
    try {
      downloadBlob(await createZip(files), name);
    } catch {
      toast.error("Couldn’t create the ZIP file.");
    } finally {
      setZipping(false);
    }
  };

  const onChange = (key: string, value: SettingValue) =>
    setOverrides((prev) => ({ ...prev, [key]: value }));

  const resultSavings =
    p.outputs.length > 0 && !combine && meta.category === "image" ? percentChange(p.inputBytes, p.outputBytes) : null;

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-3.5 py-2.5 text-sm text-primary">
        <ShieldCheck aria-hidden className="size-4 shrink-0" />
        <span>
          <strong className="font-semibold">Private by design.</strong> Your files are processed on this
          device and never uploaded.
        </span>
      </p>

      {total === 0 ? (
        <>
          <Dropzone accept={meta.accept} maxFileBytes={meta.maxFileBytes} onFiles={p.addFiles} />
          {p.rejections.length > 0 && <Rejections list={p.rejections} onDismiss={p.dismissRejections} />}
        </>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="flex min-w-0 flex-col gap-3">
            <Dropzone
              compact
              accept={meta.accept}
              maxFileBytes={meta.maxFileBytes}
              disabled={p.running}
              onFiles={p.addFiles}
            />
            {p.rejections.length > 0 && <Rejections list={p.rejections} onDismiss={p.dismissRejections} />}

            <ul className="flex flex-col gap-2" aria-label="Files">
              {p.items.map((item, index) => (
                <FileRow
                  key={item.id}
                  file={item.file}
                  job={p.jobs[item.id]}
                  showResult={!combine}
                  ordered={Boolean(meta.ordered) && total > 1}
                  isFirst={index === 0}
                  isLast={index === total - 1}
                  busy={p.running}
                  onRemove={() => p.removeItem(item.id)}
                  onMove={(d) => p.moveItem(item.id, d)}
                  onRetry={() => p.start(settings, [item.id])}
                  onDownloadAll={(files) =>
                    downloadZip(files, `${item.file.name.replace(/\.[^.]+$/, "") || "files"}.zip`)
                  }
                />
              ))}
            </ul>

            {combine && p.combined && <CombinedResult state={p.combined} />}
          </div>

          <aside className="flex flex-col gap-3 lg:sticky lg:top-20" aria-label="Options and actions">
            <Card>
              <CardHeader>
                <CardTitle>Options</CardTitle>
              </CardHeader>
              <CardContent>
                <SettingsForm
                  fields={meta.fields}
                  values={settings}
                  disabled={p.running}
                  onChange={onChange}
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex flex-col gap-3 p-5">
                {p.running && (
                  <Progress value={overall * 100} label="Overall progress" />
                )}
                <p
                  role="status"
                  aria-live="polite"
                  className="min-h-5 text-sm text-muted-foreground"
                  data-testid="status"
                >
                  {needsMore
                    ? `Add at least ${meta.minFiles} files to continue.`
                    : progressText ||
                      (p.outputs.length > 0
                        ? `${formatBytes(p.inputBytes)} → ${formatBytes(p.outputBytes)}${
                            resultSavings !== null && resultSavings < 0 ? ` (${Math.abs(resultSavings)}% smaller)` : ""
                          }`
                        : `${total} file${total === 1 ? "" : "s"} ready · ${formatBytes(p.inputBytes)}`)}
                </p>

                {p.running ? (
                  <Button variant="destructive" size="lg" onClick={p.cancel}>
                    <X /> Cancel
                  </Button>
                ) : (
                  <Button size="lg" disabled={!canStart} onClick={() => p.start(settings)}>
                    {`${verb}${total > 1 && !combine ? ` ${total} files` : ""}`}
                  </Button>
                )}

                {combine && p.outputs.length === 1 && !p.running && (
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => downloadBlob(p.outputs[0].blob, p.outputs[0].name)}
                  >
                    <Download /> Download {p.outputs[0].name}
                  </Button>
                )}
                {!combine && p.outputs.length > 1 && !p.running && (
                  <Button
                    variant="secondary"
                    size="lg"
                    disabled={zipping}
                    onClick={() => downloadZip(p.outputs, `convertly-${meta.slug}.zip`)}
                  >
                    {zipping ? <Loader2 className="animate-spin" /> : <Archive />}
                    Download all as ZIP
                  </Button>
                )}

                <Button variant="ghost" size="sm" onClick={p.clear}>
                  <Trash2 /> Clear all
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}

function CombinedResult({ state }: { state: NonNullable<ReturnType<typeof useProcessor>["combined"]> }) {
  if (state.status === "processing") {
    return (
      <Card>
        <CardContent className="flex flex-col gap-2 p-4">
          <p className="text-sm font-medium">Working…</p>
          <Progress value={state.progress * 100} label="Progress" />
        </CardContent>
      </Card>
    );
  }
  if (state.status === "error") {
    return (
      <p role="alert" className="flex items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
        {state.error}
      </p>
    );
  }
  if (state.status === "cancelled") {
    return <p className="text-sm text-muted-foreground">Cancelled.</p>;
  }
  if (state.status === "done" && state.outputs[0]) {
    const out = state.outputs[0];
    return (
      <Card data-testid="combined-result">
        <CardContent className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{out.name}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(out.blob.size)}</p>
          </div>
          <Badge variant="success">Ready</Badge>
        </CardContent>
      </Card>
    );
  }
  return null;
}

function Rejections({
  list,
  onDismiss,
}: {
  list: { name: string; reason: string }[];
  onDismiss: () => void;
}) {
  return (
    <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium">
          {list.length === 1 ? "1 file wasn’t added" : `${list.length} files weren’t added`}
        </p>
        <button type="button" aria-label="Dismiss" onClick={onDismiss} className="rounded-full p-0.5 hover:bg-destructive/10">
          <X className="size-4" />
        </button>
      </div>
      <ul className="mt-1 list-disc pl-5 text-xs">
        {list.map((r, i) => (
          <li key={`${r.name}-${i}`}>
            <span className="font-medium">{r.name}</span> — {r.reason}
          </li>
        ))}
      </ul>
    </div>
  );
}
