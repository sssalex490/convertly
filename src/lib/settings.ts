"use client";

import { useSyncExternalStore } from "react";

export interface AppSettings {
  /** Starting quality (1–100) for tools that have a quality slider. */
  defaultQuality: number;
}

const KEY = "convertly:settings:v1";
export const DEFAULT_SETTINGS: AppSettings = { defaultQuality: 85 };

let cache: AppSettings = DEFAULT_SETTINGS;
let loaded = false;
const listeners = new Set<() => void>();

function load(): AppSettings {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const q = Number(parsed.defaultQuality);
    return {
      defaultQuality: Number.isFinite(q) ? Math.min(100, Math.max(1, Math.round(q))) : 85,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function getSnapshot(): AppSettings {
  if (!loaded && typeof window !== "undefined") {
    cache = load();
    loaded = true;
  }
  return cache;
}

export function updateSettings(patch: Partial<AppSettings>): void {
  cache = { ...getSnapshot(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* storage may be unavailable (private mode); keep in-memory value */
  }
  listeners.forEach((l) => l());
}

export function resetSettings(): void {
  cache = DEFAULT_SETTINGS;
  loaded = true;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useSettings(): AppSettings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSnapshot,
    () => DEFAULT_SETTINGS,
  );
}
