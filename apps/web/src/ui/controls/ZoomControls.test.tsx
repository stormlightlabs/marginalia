import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ZoomControls } from "./ZoomControls";

describe("ZoomControls", () => {
  it("renders current zoom percentage", () => {
    const onScaleChange = vi.fn();
    render(<ZoomControls scale={1.5} onScaleChange={onScaleChange} />);

    const select = screen.getByRole("combobox");
    expect(select).toBeInTheDocument();
    expect(select).toHaveValue("1.5");
  });

  it("calls onScaleChange when zoom in button is clicked", async () => {
    const user = userEvent.setup();
    const onScaleChange = vi.fn();
    render(<ZoomControls scale={1.0} onScaleChange={onScaleChange} />);

    const zoomInButton = screen.getByLabelText("Zoom in");
    await user.click(zoomInButton);

    expect(onScaleChange).toHaveBeenCalledWith(1.1);
  });

  it("calls onScaleChange when zoom out button is clicked", async () => {
    const user = userEvent.setup();
    const onScaleChange = vi.fn();
    render(<ZoomControls scale={1.0} onScaleChange={onScaleChange} />);

    const zoomOutButton = screen.getByLabelText("Zoom out");
    await user.click(zoomOutButton);

    expect(onScaleChange).toHaveBeenCalledWith(0.9);
  });

  it("disables zoom out when at minimum scale", () => {
    const onScaleChange = vi.fn();
    render(<ZoomControls scale={0.1} onScaleChange={onScaleChange} minScale={0.1} />);

    const zoomOutButton = screen.getByLabelText("Zoom out");
    expect(zoomOutButton).toBeDisabled();
  });

  it("disables zoom in when at maximum scale", () => {
    const onScaleChange = vi.fn();
    render(<ZoomControls scale={5.0} onScaleChange={onScaleChange} maxScale={5.0} />);

    const zoomInButton = screen.getByLabelText("Zoom in");
    expect(zoomInButton).toBeDisabled();
  });

  it("changes scale when preset is selected", async () => {
    const user = userEvent.setup();
    const onScaleChange = vi.fn();
    render(<ZoomControls scale={1.0} onScaleChange={onScaleChange} />);

    const select = screen.getByRole("combobox");
    await user.selectOptions(select, "2");

    expect(onScaleChange).toHaveBeenCalledWith(2);
  });
});
