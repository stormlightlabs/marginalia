import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PdfToolbar } from "./PdfToolbar";

describe("PdfToolbar", () => {
  const defaultProps = {
    currentTool: "select" as const,
    currentPage: 1,
    totalPages: 10,
    scale: 1.0,
    rotation: 0,
    onPageChange: vi.fn(),
    onScaleChange: vi.fn(),
    onRotationChange: vi.fn(),
    onToolChange: vi.fn(),
  };

  it("renders page controls", () => {
    render(<PdfToolbar {...defaultProps} />);

    expect(screen.getByDisplayValue("1")).toBeInTheDocument();
    expect(screen.getByText("/ 10")).toBeInTheDocument();
  });

  it("renders zoom controls", () => {
    render(<PdfToolbar {...defaultProps} />);

    const select = screen.getByRole("combobox");
    expect(select).toBeInTheDocument();
    expect(select).toHaveValue("1");
  });

  it("renders rotate controls", () => {
    render(<PdfToolbar {...defaultProps} />);

    const rotation = screen.getByText("0°");
    expect(rotation).toBeInTheDocument();
  });

  it("renders document title when provided", () => {
    render(<PdfToolbar {...defaultProps} documentTitle="Test Document" />);

    expect(screen.getByText("Test Document")).toBeInTheDocument();
  });

  it("does not render document title when not provided", () => {
    render(<PdfToolbar {...defaultProps} />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("renders thumbnail toggle button when handler provided", () => {
    render(<PdfToolbar {...defaultProps} showThumbnails={false} onToggleThumbnails={vi.fn()} />);

    expect(screen.getByText("Thumbnails")).toBeInTheDocument();
  });

  it("does not render thumbnail toggle button when handler not provided", () => {
    render(<PdfToolbar {...defaultProps} />);

    expect(screen.queryByText(/Thumbnails/i)).not.toBeInTheDocument();
  });

  it("shows 'Hide' when thumbnails are visible", () => {
    render(<PdfToolbar {...defaultProps} showThumbnails={true} onToggleThumbnails={vi.fn()} />);

    expect(screen.getByText("Hide")).toBeInTheDocument();
  });

  it("calls onToggleThumbnails when clicked", async () => {
    const onToggleThumbnails = vi.fn();
    const user = userEvent.setup();

    render(<PdfToolbar {...defaultProps} showThumbnails={false} onToggleThumbnails={onToggleThumbnails} />);

    const button = screen.getByText("Thumbnails");
    await user.click(button);

    expect(onToggleThumbnails).toHaveBeenCalledTimes(1);
  });
});
