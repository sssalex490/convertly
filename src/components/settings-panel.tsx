"use client";

import { useState, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { resetSettings, updateSettings, useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

const subscribe = () => () => {};

async function clearOfflineData(): Promise<void> {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((r) => r.unregister()));
  }
  if ("caches" in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
  }
}

export function SettingsPanel() {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { theme = "system", setTheme } = useTheme();
  const settings = useSettings();
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Follow your device or pick a theme.</CardDescription>
        </CardHeader>
        <CardContent>
          <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2">
            {THEMES.map(({ value, label, icon: Icon }) => {
              const active = mounted && theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTheme(value)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-sm transition-colors",
                    active ? "border-primary bg-primary-soft text-primary" : "hover:bg-muted",
                  )}
                >
                  <Icon aria-hidden className="size-5" />
                  {label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Default quality</CardTitle>
          <CardDescription>
            Starting quality for tools with a quality slider (JPG, WebP, AVIF). You can still change it per
            tool.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-2 flex justify-between text-sm">
            <span>Quality</span>
            <output className="tabular-nums text-muted-foreground">{settings.defaultQuality}%</output>
          </div>
          <Slider
            aria-label="Default quality"
            min={1}
            max={100}
            step={1}
            value={[settings.defaultQuality]}
            onValueChange={([v]) => updateSettings({ defaultQuality: v })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Offline data &amp; storage</CardTitle>
          <CardDescription>
            Convertly stores only its own app files and these preferences. Your files are never saved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <Button
            variant="outline"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await clearOfflineData();
                toast.success("Offline cache cleared. It will rebuild on your next visit.");
              } catch {
                toast.error("Couldn’t clear the offline cache.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Clear offline cache
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              resetSettings();
              setTheme("system");
              toast.success("Settings reset.");
            }}
          >
            Reset settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
