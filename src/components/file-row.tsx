"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, ArrowDown, ArrowUp, CheckCircle2, Download, FileText, RotateCw, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { downloadBlob } from "@/lib/download";
import type { JobState } from "@/lib/engine";
import { formatBytes, percentChange } from "@/lib/format";
import type { OutputFile } from "@/lib/tools/types";

interface FileRowProps {
  file: File;
  job?: JobState;
  /** In combine mode the row only shows the input; results live elsewhere. */
  showResult: boolean;
  ordered: boolean;
  isFirst: boolean;
  isLast: boolean;
  busy: boolean;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  onRetry: () => void;
  onDownloadAll: (outputs: OutputFile[]) => void;
}

const THUMB_LIMIT = 40 * 1024 * 1024;

function Thumb({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null);
  const previewable =
    /^image\/(png|jpe?g|webp|avif|gif|bmp)$/.test(file.type) && file.size <= THUMB_LIMIT;
  useEffect(() => {
    const img = ref.current;
    if (!previewable || !img) return;
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
  }, [file, previewable]);
  return (
    <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground">
      {previewable ? (
        // eslint-disable-next-line @next/next/no-img-element -- blob: URLs are not optimizable
        <img ref={ref} alt="" className="size-full object-cover" />
      ) : (
        <FileText aria-hidden className="size-5" />
      )}
    </div>
  );
}

export function FileRow({
  file,
  job,
  showResult,
  ordered,
  isFirst,
  isLast,
  busy,
  onRemove,
  onMove,
  onRetry,
  onDownloadAll,
}: FileRowProps) {
  const status = job?.status ?? "queued";
  const outputs = job?.outputs ?? [];
  const outBytes = outputs.reduce((n, o) => n + o.blob.size, 0);
  const done = showResult && status === "done" && outputs.length > 0;
  const delta = done ? percentChange(file.size, outBytes) : 0;
  const note = outputs.find((o) => o.note)?.note;

  return (
    <li className="rounded-2xl border bg-card p-3" data-testid="file-row" data-status={status}>
      <div className="flex items-center gap-3">
        <Thumb file={file} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={file.name}>
            {file.name}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>{formatBytes(file.size)}</span>
            {done && (
              <>
                <span aria-hidden>→</span>
                <span className="font-medium text-foreground" data-testid="after-size">
                  {formatBytes(outBytes)}
                </span>
                {outputs.length === 1 && (
                  <Badge variant={delta <= 0 ? "success" : "muted"}>
                    {delta <= 0 ? `${Math.abs(delta)}% smaller` : `${delta}% larger`}
                  </Badge>
                )}
                {outputs.length > 1 && <Badge variant="muted">{outputs.length} files</Badge>}
              </>
            )}
            {showResult && status === "processing" && <span>Processing…</span>}
            {showResult && status === "queued" && job && <span>Waiting…</span>}
            {showResult && status === "cancelled" && <span>Cancelled</span>}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {ordered && !busy && (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${file.name} up`}
                disabled={isFirst}
                onClick={() => onMove(-1)}
              >
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${file.name} down`}
                disabled={isLast}
                onClick={() => onMove(1)}
              >
                <ArrowDown />
              </Button>
            </>
          )}
          {done && outputs.length === 1 && (
            <Button
              size="sm"
              onClick={() => downloadBlob(outputs[0].blob, outputs[0].name)}
              aria-label={`Download ${outputs[0].name}`}
            >
              <Download /> Download
            </Button>
          )}
          {done && outputs.length > 1 && (
            <Button size="sm" onClick={() => onDownloadAll(outputs)} aria-label={`Download ${outputs.length} files from ${file.name} as ZIP`}>
              <Download /> ZIP
            </Button>
          )}
          {showResult && status === "error" && (
            <Button variant="secondary" size="sm" onClick={onRetry} disabled={busy}>
              <RotateCw /> Retry
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${file.name}`}
            onClick={onRemove}
            disabled={busy && status === "processing"}
          >
            <X />
          </Button>
        </div>
      </div>

      {showResult && status === "processing" && (
        <Progress className="mt-3" value={(job?.progress ?? 0) * 100} label={`Progress for ${file.name}`} />
      )}
      {showResult && status === "error" && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-xs text-destructive">
          <AlertCircle aria-hidden className="mt-px size-3.5 shrink-0" />
          {job?.error}
        </p>
      )}
      {done && note && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
          <CheckCircle2 aria-hidden className="mt-px size-3.5 shrink-0" />
          {note}
        </p>
      )}
      {done && outputs.length > 1 && (
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer text-muted-foreground">Show files</summary>
          <ul className="mt-2 flex flex-col gap-1">
            {outputs.map((o) => (
              <li key={o.name} className="flex items-center justify-between gap-2">
                <span className="truncate">{o.name}</span>
                <button
                  type="button"
                  className="shrink-0 text-primary hover:underline"
                  onClick={() => downloadBlob(o.blob, o.name)}
                >
                  {formatBytes(o.blob.size)} · Download
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}
