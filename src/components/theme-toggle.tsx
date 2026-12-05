"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

const ORDER = ["system", "light", "dark"] as const;
const subscribe = () => () => {};

/** Cycles System → Light → Dark. Rendered only after mount to avoid a hydration mismatch. */
export function ThemeToggle() {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { theme = "system", setTheme } = useTheme();
  const current = (ORDER as readonly string[]).includes(theme) ? theme : "system";
  const next = ORDER[(ORDER.indexOf(current as (typeof ORDER)[number]) + 1) % ORDER.length];
  const Icon = current === "dark" ? Moon : current === "light" ? Sun : Monitor;

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={mounted ? `Theme: ${current}. Switch to ${next}` : "Toggle theme"}
      title={mounted ? `Theme: ${current}` : "Toggle theme"}
      onClick={() => setTheme(next)}
    >
      {mounted ? <Icon /> : <Monitor />}
    </Button>
  );
}
