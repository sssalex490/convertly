"use client";

import { useId } from "react";
import { Input, Select } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import type { Field, Settings, SettingValue } from "@/lib/tools/types";

export function isVisible(field: Field, settings: Settings): boolean {
  if (!field.showWhen) return true;
  const current = settings[field.showWhen.key];
  const expected = field.showWhen.equals;
  return Array.isArray(expected) ? expected.includes(current) : expected === current;
}

interface SettingsFormProps {
  fields: Field[];
  values: Settings;
  disabled?: boolean;
  onChange: (key: string, value: SettingValue) => void;
}

export function SettingsForm({ fields, values, disabled, onChange }: SettingsFormProps) {
  const prefix = useId();
  const visible = fields.filter((f) => isVisible(f, values));
  if (visible.length === 0) {
    return <p className="text-sm text-muted-foreground">No options needed for this tool.</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      {visible.map((field) => {
        const id = `${prefix}-${field.key}`;
        const helpId = field.help ? `${id}-help` : undefined;
        const value = values[field.key];
        return (
          <div key={field.key} className="flex flex-col gap-2">
            {field.type === "switch" ? (
              <div className="flex items-center justify-between gap-3">
                <label htmlFor={id} className="text-sm font-medium">
                  {field.label}
                </label>
                <Switch
                  id={id}
                  aria-describedby={helpId}
                  checked={value === true}
                  disabled={disabled}
                  onCheckedChange={(checked) => onChange(field.key, checked)}
                />
              </div>
            ) : (
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={id} className="text-sm font-medium">
                  {field.label}
                </label>
                {field.type === "range" && (
                  <output htmlFor={id} className="text-sm tabular-nums text-muted-foreground">
                    {String(value)}
                    {field.unit ?? ""}
                  </output>
                )}
              </div>
            )}

            {field.type === "select" && (
              <Select
                id={id}
                aria-describedby={helpId}
                disabled={disabled}
                value={String(value ?? "")}
                onChange={(e) => onChange(field.key, e.target.value)}
              >
                {field.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            )}
            {field.type === "range" && (
              <Slider
                id={id}
                aria-label={field.label}
                aria-describedby={helpId}
                min={field.min}
                max={field.max}
                step={field.step}
                disabled={disabled}
                value={[Number(value ?? field.min)]}
                onValueChange={([v]) => onChange(field.key, v)}
              />
            )}
            {field.type === "number" && (
              <Input
                id={id}
                aria-describedby={helpId}
                type="number"
                inputMode="numeric"
                min={field.min}
                max={field.max}
                placeholder={field.placeholder}
                disabled={disabled}
                value={String(value ?? "")}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            )}
            {field.type === "text" && (
              <Input
                id={id}
                aria-describedby={helpId}
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder={field.placeholder}
                disabled={disabled}
                value={String(value ?? "")}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            )}
            {field.help && (
              <p id={helpId} className="text-xs text-muted-foreground">
                {field.help}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
