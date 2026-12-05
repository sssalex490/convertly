import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/lib/faq";

/** Accessible, JS-free accordion built on native <details>. */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y overflow-hidden rounded-2xl border bg-card">
      {items.map((item) => (
        <details key={item.q} className="group px-5 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
            {item.q}
            <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-3 text-[15px] leading-7 text-muted-foreground">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
