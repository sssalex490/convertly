import type { Metadata } from "next";
import { Info } from "lucide-react";
import { PageHeader } from "@/components/prose";
import { ToolCard } from "@/components/tool-card";
import { toolsByCategory, UNSUPPORTED } from "@/lib/tools/meta";

export const metadata: Metadata = {
  title: "All tools",
  description:
    "Image converter, compressor and resizer, PDF merge, split, PDF to image, image to PDF and more. All free and processed locally in your browser.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader
        title="All tools"
        description="Every tool runs on your device. Pick one to get started."
      />
      <div className="flex flex-col gap-10">
        {toolsByCategory().map(({ category, label, tools }) => (
          <section key={category} aria-labelledby={`cat-${category}`}>
            <h2 id={`cat-${category}`} className="mb-4 text-lg font-semibold tracking-tight">
              {label}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((tool) => (
                <ToolCard key={tool.slug} tool={tool} />
              ))}
            </div>
          </section>
        ))}

        <section aria-labelledby="unsupported" className="rounded-2xl border bg-card p-5">
          <h2 id="unsupported" className="mb-2 flex items-center gap-2 font-semibold tracking-tight">
            <Info aria-hidden className="size-4 text-muted-foreground" /> Not supported
          </h2>
          <p className="mb-3 text-sm text-muted-foreground">
            We’d rather be honest than pretend. These can’t be done reliably in a browser-only, private app:
          </p>
          <ul className="list-disc pl-5 text-sm leading-7">
            {UNSUPPORTED.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
