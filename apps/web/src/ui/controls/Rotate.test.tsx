import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RotateButton } from "./Rotate";

describe("RotateButton", () => {
  it("renders current rotation", () => {
    const onRotationChange = vi.fn();
    render(<RotateButton rotation={90} onRotationChange={onRotationChange} />);

    const rotation = screen.getByText((_content, element) => {
      return element?.textContent === "90°";
    });
    expect(rotation).toBeInTheDocument();
  });

  it("rotates clockwise by 90 degrees", async () => {
    const user = userEvent.setup();
    const onRotationChange = vi.fn();
    render(<RotateButton rotation={0} onRotationChange={onRotationChange} />);

    const clockwiseButton = screen.getByLabelText("Rotate clockwise");
    await user.click(clockwiseButton);

    expect(onRotationChange).toHaveBeenCalledWith(90);
  });

  it("rotates counterclockwise by 90 degrees", async () => {
    const user = userEvent.setup();
    const onRotationChange = vi.fn();
    render(<RotateButton rotation={90} onRotationChange={onRotationChange} />);

    const counterClockwiseButton = screen.getByLabelText("Rotate counterclockwise");
    await user.click(counterClockwiseButton);

    expect(onRotationChange).toHaveBeenCalledWith(0);
  });

  it("wraps rotation at 360 degrees", async () => {
    const user = userEvent.setup();
    const onRotationChange = vi.fn();
    render(<RotateButton rotation={270} onRotationChange={onRotationChange} />);

    const clockwiseButton = screen.getByLabelText("Rotate clockwise");
    await user.click(clockwiseButton);

    expect(onRotationChange).toHaveBeenCalledWith(0);
  });

  it("handles negative rotation correctly", async () => {
    const user = userEvent.setup();
    const onRotationChange = vi.fn();
    render(<RotateButton rotation={0} onRotationChange={onRotationChange} />);

    const counterClockwiseButton = screen.getByLabelText("Rotate counterclockwise");
    await user.click(counterClockwiseButton);

    expect(onRotationChange).toHaveBeenCalledWith(270);
  });
});
