import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Dropzone } from "@/components/dropzone";

const accept = { mimes: ["image/png"], exts: ["png"] };
const png = (name = "a.png") => new File(["x"], name, { type: "image/png" });

describe("Dropzone", () => {
  it("shows accepted types, the size limit and the paste hint", () => {
    render(<Dropzone accept={accept} maxFileBytes={5 * 1024 * 1024} onFiles={() => {}} />);
    expect(screen.getByText(/PNG · up to 5 MB each/)).toBeInTheDocument();
    expect(screen.getByText(/paste from your clipboard/i)).toBeInTheDocument();
  });

  it("passes files chosen with the picker and resets the input", async () => {
    const onFiles = vi.fn();
    render(<Dropzone accept={accept} maxFileBytes={1000} onFiles={onFiles} />);
    const input = screen.getByTestId("file-input") as HTMLInputElement;
    expect(input.accept).toContain(".png");
    await userEvent.upload(input, [png("a.png"), png("b.png")]);
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0][0].map((f: File) => f.name)).toEqual(["a.png", "b.png"]);
    expect(input.value).toBe("");
  });

  it("accepts dropped files and toggles the dragging state", () => {
    const onFiles = vi.fn();
    render(<Dropzone accept={accept} maxFileBytes={1000} onFiles={onFiles} />);
    const zone = screen.getByTestId("dropzone");
    fireEvent.dragEnter(zone);
    expect(zone).toHaveAttribute("data-dragging", "true");
    fireEvent.drop(zone, { dataTransfer: { files: [png("dropped.png")] } });
    expect(zone).toHaveAttribute("data-dragging", "false");
    expect(onFiles.mock.calls[0][0][0].name).toBe("dropped.png");
  });

  it("handles pasted images and gives them a safe name", () => {
    const onFiles = vi.fn();
    render(<Dropzone accept={accept} maxFileBytes={1000} onFiles={onFiles} />);
    const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(event, "clipboardData", { value: { files: [png("image.png")] } });
    document.dispatchEvent(event);
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0][0][0].name).toMatch(/^pasted-[\d-T]+\.png$/);
    expect(event.defaultPrevented).toBe(true);
  });

  it("does not hijack paste inside text fields", () => {
    const onFiles = vi.fn();
    render(
      <>
        <input aria-label="notes" />
        <Dropzone accept={accept} maxFileBytes={1000} onFiles={onFiles} />
      </>,
    );
    const field = screen.getByLabelText("notes");
    const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(event, "clipboardData", { value: { files: [png()] } });
    field.dispatchEvent(event);
    expect(onFiles).not.toHaveBeenCalled();
  });

  it("ignores everything when disabled", () => {
    const onFiles = vi.fn();
    render(<Dropzone accept={accept} maxFileBytes={1000} disabled onFiles={onFiles} />);
    fireEvent.drop(screen.getByTestId("dropzone"), { dataTransfer: { files: [png()] } });
    expect(onFiles).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Choose files" })).toBeDisabled();
  });
});
