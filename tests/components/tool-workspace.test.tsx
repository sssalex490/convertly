import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToolWorkspace } from "@/components/tool-workspace";
import { getTool } from "@/lib/tools/meta";
import type { Runner } from "@/lib/tools/types";

const downloads: { name: string; size: number }[] = [];
vi.mock("@/lib/download", () => ({
  downloadBlob: (blob: Blob, name: string) => downloads.push({ name, size: blob.size }),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34];
const png = (name: string, extra = 100) =>
  new File([new Uint8Array([...PNG_MAGIC, ...new Array(extra).fill(1)])], name, { type: "image/png" });
const pdf = (name: string) => new File([new Uint8Array(PDF_MAGIC)], name, { type: "application/pdf" });

const shrinkRunner: Runner = async ([file], _s, ctx) => {
  ctx.onProgress(0.5);
  return [{ name: file.name.replace(/\.png$/, ".webp"), blob: new Blob(["tiny"]), mime: "image/webp" }];
};

beforeEach(() => {
  downloads.length = 0;
});

// Browsers let users pick "All files" past the accept filter, so don't apply it here.
const user = userEvent.setup({ applyAccept: false });
const upload = (files: File[]) =>
  user.upload(screen.getByTestId("file-input") as HTMLInputElement, files);

describe("ToolWorkspace — convert flow", () => {
  const meta = getTool("image-converter")!;

  it("starts with the privacy notice and an empty dropzone", () => {
    render(<ToolWorkspace meta={meta} runner={shrinkRunner} />);
    expect(screen.getByText(/never uploaded/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose files" })).toBeInTheDocument();
  });

  it("adds files, converts them, shows before/after sizes and downloads", async () => {
    render(<ToolWorkspace meta={meta} runner={shrinkRunner} />);
    await upload([png("holiday.png", 2000)]);

    const row = await screen.findByTestId("file-row");
    expect(within(row).getByText("holiday.png")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Convert" }));
    await waitFor(() => expect(screen.getByTestId("file-row")).toHaveAttribute("data-status", "done"));

    expect(within(row).getByTestId("after-size")).toHaveTextContent("4 B");
    expect(within(row).getByText(/% smaller/)).toBeInTheDocument();

    await userEvent.click(within(row).getByRole("button", { name: /Download holiday\.webp/ }));
    expect(downloads).toEqual([{ name: "holiday.webp", size: 4 }]);
  });

  it("converts a batch and offers Download all as ZIP", async () => {
    render(<ToolWorkspace meta={meta} runner={shrinkRunner} />);
    await upload([png("a.png"), png("b.png"), png("c.png")]);
    expect(await screen.findAllByTestId("file-row")).toHaveLength(3);

    await userEvent.click(screen.getByRole("button", { name: "Convert 3 files" }));
    await waitFor(() =>
      screen.getAllByTestId("file-row").forEach((r) => expect(r).toHaveAttribute("data-status", "done")),
    );
    expect(screen.getByRole("button", { name: /Download all as ZIP/ })).toBeEnabled();
    expect(screen.getByTestId("status")).toHaveTextContent("12 B");
  });

  it("rejects unsupported and spoofed files with a visible reason", async () => {
    render(<ToolWorkspace meta={meta} runner={shrinkRunner} />);
    const spoofed = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0])], "evil.png", {
      type: "image/png",
    });
    const wrongType = new File(["hello"], "notes.docx", { type: "application/msword" });
    await upload([png("ok.png"), spoofed, wrongType]);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("2 files weren’t added");
    expect(alert).toHaveTextContent("evil.png");
    expect(alert).toHaveTextContent(/Unsupported file type/);
    expect(screen.getAllByTestId("file-row")).toHaveLength(1);
  });

  it("shows an error for a failed file and lets the user retry just that file", async () => {
    let calls = 0;
    const flaky: Runner = async (files, s, ctx) => {
      calls += 1;
      if (calls === 1) throw new Error("boom");
      return shrinkRunner(files, s, ctx);
    };
    render(<ToolWorkspace meta={meta} runner={flaky} />);
    await upload([png("a.png")]);
    await userEvent.click(await screen.findByRole("button", { name: "Convert" }));

    await waitFor(() => expect(screen.getByTestId("file-row")).toHaveAttribute("data-status", "error"));
    expect(within(screen.getByTestId("file-row")).getByRole("alert")).toHaveTextContent(/Something went wrong/);

    await userEvent.click(screen.getByRole("button", { name: /Retry/ }));
    await waitFor(() => expect(screen.getByTestId("file-row")).toHaveAttribute("data-status", "done"));
  });

  it("cancels a running conversion", async () => {
    const slow: Runner = (_f, _s, ctx) =>
      new Promise((_resolve, reject) => {
        ctx.signal.addEventListener("abort", () => reject(new DOMException("Cancelled", "AbortError")));
      });
    render(<ToolWorkspace meta={meta} runner={slow} />);
    await upload([png("a.png")]);
    await userEvent.click(await screen.findByRole("button", { name: "Convert" }));
    expect(await screen.findByRole("progressbar", { name: "Overall progress" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.getByTestId("file-row")).toHaveAttribute("data-status", "cancelled"));
    expect(screen.getByRole("button", { name: "Convert" })).toBeEnabled();
  });

  it("passes the chosen options to the runner", async () => {
    const spy = vi.fn(shrinkRunner);
    render(<ToolWorkspace meta={meta} runner={spy} />);
    await upload([png("a.png")]);
    await userEvent.selectOptions(await screen.findByLabelText("Convert to"), "jpeg");
    await userEvent.click(screen.getByRole("button", { name: "Convert" }));
    await waitFor(() => expect(spy).toHaveBeenCalled());
    expect(spy.mock.calls[0][1]).toMatchObject({ format: "jpeg" });
  });

  it("removes files and clears the list", async () => {
    render(<ToolWorkspace meta={meta} runner={shrinkRunner} />);
    await upload([png("a.png"), png("b.png")]);
    await userEvent.click(await screen.findByRole("button", { name: "Remove a.png" }));
    expect(screen.getAllByTestId("file-row")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: /Clear all/ }));
    expect(screen.getByRole("button", { name: "Choose files" })).toBeInTheDocument();
  });
});

describe("ToolWorkspace — merge (combine, ordered) flow", () => {
  const meta = getTool("pdf-merge")!;
  const mergeRunner: Runner = vi.fn(async (files: File[]) => [
    { name: "merged.pdf", blob: new Blob([files.map((f) => f.name).join("|")]), mime: "application/pdf" },
  ]);

  it("requires two files, supports reordering and downloads one merged file", async () => {
    render(<ToolWorkspace meta={meta} runner={mergeRunner} />);
    await upload([pdf("one.pdf")]);
    expect(await screen.findByTestId("status")).toHaveTextContent("Add at least 2 files");
    expect(screen.getByRole("button", { name: "Merge" })).toBeDisabled();

    await upload([pdf("two.pdf")]);
    await waitFor(() => expect(screen.getByRole("button", { name: "Merge" })).toBeEnabled());

    await userEvent.click(screen.getByRole("button", { name: "Move two.pdf up" }));
    const names = screen.getAllByTestId("file-row").map((r) => within(r).getByTitle(/\.pdf$/).textContent);
    expect(names).toEqual(["two.pdf", "one.pdf"]);

    await userEvent.click(screen.getByRole("button", { name: "Merge" }));
    const result = await screen.findByTestId("combined-result");
    expect(result).toHaveTextContent("merged.pdf");
    expect((mergeRunner as ReturnType<typeof vi.fn>).mock.calls[0][0].map((f: File) => f.name)).toEqual([
      "two.pdf",
      "one.pdf",
    ]);

    await userEvent.click(screen.getByRole("button", { name: /Download merged\.pdf/ }));
    expect(downloads[0].name).toBe("merged.pdf");
  });

  it("only accepts PDFs", async () => {
    render(<ToolWorkspace meta={meta} runner={mergeRunner} />);
    await upload([png("image.png")]);
    expect(await screen.findByRole("alert")).toHaveTextContent(/Unsupported file type/);
  });
});
