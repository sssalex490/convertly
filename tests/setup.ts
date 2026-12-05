import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeAll } from "vitest";

beforeAll(() => {
  // jsdom doesn't implement these browser APIs (used by Radix UI and previews).
  if (!URL.createObjectURL) URL.createObjectURL = () => "blob:mock";
  if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {};
  if (!("ResizeObserver" in globalThis)) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => cleanup());
