import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ToolIcon } from "@/components/tool-icon";
import type { ToolMeta } from "@/lib/tools/types";

export function ToolCard({ tool }: { tool: ToolMeta }) {
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="group flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-md"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
        <ToolIcon name={tool.icon} className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium tracking-tight">{tool.name}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{tool.tagline}</span>
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
