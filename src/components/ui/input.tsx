import * as React from "react";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-10 w-full rounded-xl border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground/70 sm:text-sm";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

/** Native select: best-in-class accessibility and the OS picker on phones. */
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn(fieldClass, "appearance-auto pr-8", className)} {...props} />;
}

export { Input, Select };
