"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ClipboardPaste, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AcceptRule } from "@/lib/validation";

interface DropzoneProps {
  accept: AcceptRule;
  maxFileBytes: number;
  multiple?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onFiles: (files: File[]) => void;
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName);
}

export function Dropzone({
  accept,
  maxFileBytes,
  multiple = true,
  disabled,
  compact,
  onFiles,
}: DropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  const emit = useCallback(
    (list: FileList | File[] | null | undefined) => {
      const files = list ? Array.from(list) : [];
      if (files.length > 0 && !disabled) onFiles(multiple ? files : files.slice(0, 1));
    },
    [disabled, multiple, onFiles],
  );

  // Clipboard paste: Ctrl/⌘+V anywhere on the page (except inside form fields).
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isEditable(event.target)) return;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length === 0) return;
      event.preventDefault();
      const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      emit(
        files.map((f, i) =>
          /^image\//.test(f.type) && (!f.name || /^image\.\w+$/i.test(f.name))
            ? new File([f], `pasted-${stamp}${files.length > 1 ? `-${i + 1}` : ""}.${f.type.split("/")[1] || "png"}`, {
                type: f.type,
              })
            : f,
        ),
      );
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [emit]);

  const acceptAttr = [...accept.exts.map((e) => `.${e}`), ...accept.mimes].join(",");
  const typeLabel = accept.exts
    .filter((e) => e !== "jpeg" && e !== "markdown")
    .map((e) => e.toUpperCase())
    .join(", ");

  return (
    <div
      data-testid="dropzone"
      data-dragging={dragging}
      onDragEnter={(e) => {
        e.preventDefault();
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        depth.current = 0;
        setDragging(false);
        emit(e.dataTransfer.files);
      }}
      className={cn(
        "rounded-2xl border-2 border-dashed bg-card text-center transition-colors",
        dragging ? "border-primary bg-primary-soft" : "border-input",
        compact ? "flex items-center justify-between gap-3 p-3 text-left" : "px-6 py-12 sm:py-16",
        disabled && "opacity-60",
      )}
    >
      <input
        ref={inputRef}
        id={inputId}
        data-testid="file-input"
        type="file"
        className="sr-only"
        accept={acceptAttr}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          emit(e.target.files);
          e.target.value = ""; // allow re-selecting the same file
        }}
      />
      {compact ? (
        <>
          <p className="text-sm text-muted-foreground">Drop or paste more files here</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <Plus /> Add files
          </Button>
        </>
      ) : (
        <div className="mx-auto flex max-w-sm flex-col items-center gap-4">
          <div className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
            <Upload aria-hidden className="size-6" />
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight">Drop files here</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {typeLabel} · up to {formatBytes(maxFileBytes)} each
            </p>
          </div>
          <Button type="button" size="lg" disabled={disabled} onClick={() => inputRef.current?.click()}>
            Choose files
          </Button>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ClipboardPaste aria-hidden className="size-3.5" />
            You can also paste from your clipboard
          </p>
        </div>
      )}
    </div>
  );
}
