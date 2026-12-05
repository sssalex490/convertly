import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { SettingsForm } from "@/components/settings-form";
import { getTool } from "@/lib/tools/meta";
import type { Settings } from "@/lib/tools/types";

function Harness({ slug }: { slug: string }) {
  const tool = getTool(slug)!;
  const [values, setValues] = useState<Settings>(tool.defaults);
  return (
    <SettingsForm
      fields={tool.fields}
      values={values}
      onChange={(k, v) => setValues((prev) => ({ ...prev, [k]: v }))}
    />
  );
}

describe("SettingsForm", () => {
  it("renders labelled controls", () => {
    render(<Harness slug="image-converter" />);
    expect(screen.getByLabelText("Convert to")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Quality" })).toBeInTheDocument();
  });

  it("shows and hides dependent fields when a setting changes", async () => {
    render(<Harness slug="image-converter" />);
    const format = screen.getByLabelText("Convert to");
    await userEvent.selectOptions(format, "png");
    expect(screen.queryByRole("slider", { name: "Quality" })).not.toBeInTheDocument();
    await userEvent.selectOptions(format, "jpeg");
    expect(screen.getByRole("slider", { name: "Quality" })).toBeInTheDocument();
    expect(screen.getByLabelText("Transparent areas become")).toBeInTheDocument();
  });

  it("switches resize inputs by mode", async () => {
    render(<Harness slug="image-resizer" />);
    expect(screen.getByRole("slider", { name: "Scale" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Width (px)")).not.toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Resize by"), "fit");
    await userEvent.type(screen.getByLabelText("Width (px)"), "800");
    expect(screen.getByLabelText("Width (px)")).toHaveValue(800);
  });

  it("toggles switches", async () => {
    render(<Harness slug="image-resizer" />);
    const sw = screen.getByRole("switch", { name: "Allow enlarging" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
  });

  it("explains when a tool has no options", () => {
    render(<Harness slug="pdf-merge" />);
    expect(screen.getByText(/No options needed/)).toBeInTheDocument();
  });
});
