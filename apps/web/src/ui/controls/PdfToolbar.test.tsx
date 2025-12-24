import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PdfToolbar } from "./PdfToolbar";

describe("PdfToolbar", () => {
  const defaultProps = {
    currentPage: 1,
    totalPages: 10,
    scale: 1.0,
    rotation: 0,
    onPageChange: vi.fn(),
    onScaleChange: vi.fn(),
    onRotationChange: vi.fn(),
  };

  it("renders page controls", () => {
    render(<PdfToolbar {...defaultProps} />);

    expect(screen.getByDisplayValue("1")).toBeInTheDocument();
    expect(screen.getByText("/ 10")).toBeInTheDocument();
  });

  it("renders zoom controls", () => {
    render(<PdfToolbar {...defaultProps} />);

    const percentage = screen.getByText("100%", { selector: "span" });
    expect(percentage).toBeInTheDocument();
  });

  it("renders rotate controls", () => {
    render(<PdfToolbar {...defaultProps} />);

    const rotation = screen.getByText((_content, element) => {
      return element?.textContent === "0°";
    });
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
});
