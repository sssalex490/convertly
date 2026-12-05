import { describe, expect, it } from "vitest";
import { RUNNERS } from "@/lib/tools/runners";
import { getTool, TOOLS } from "@/lib/tools/meta";
import { isVisible } from "@/components/settings-form";

describe("tool registry", () => {
  it("has unique slugs", () => {
    const slugs = TOOLS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("maps every tool to an implemented runner (no unsupported claims)", () => {
    for (const tool of TOOLS) expect(RUNNERS[tool.runner], tool.slug).toBeTypeOf("function");
  });

  it("has defaults for every field and valid select defaults", () => {
    for (const tool of TOOLS) {
      for (const field of tool.fields) {
        expect(tool.defaults, `${tool.slug}.${field.key}`).toHaveProperty(field.key);
        if (field.type === "select") {
          const values = field.options.map((o) => o.value);
          expect(values, `${tool.slug}.${field.key}`).toContain(String(tool.defaults[field.key]));
        }
      }
    }
  });

  it("documents limitations and has how-to steps for each tool", () => {
    for (const tool of TOOLS) {
      expect(tool.howTo.length, tool.slug).toBeGreaterThan(0);
      expect(tool.limitations.length, tool.slug).toBeGreaterThan(0);
      expect(tool.accept.exts.length, tool.slug).toBeGreaterThan(0);
    }
  });

  it("looks tools up by slug", () => {
    expect(getTool("pdf-merge")?.minFiles).toBe(2);
    expect(getTool("nope")).toBeUndefined();
  });
});

describe("conditional fields", () => {
  const converter = getTool("image-converter")!;
  const quality = converter.fields.find((f) => f.key === "quality")!;
  it("hides quality for PNG and shows it for lossy formats", () => {
    expect(isVisible(quality, { ...converter.defaults, format: "png" })).toBe(false);
    expect(isVisible(quality, { ...converter.defaults, format: "webp" })).toBe(true);
  });
});
