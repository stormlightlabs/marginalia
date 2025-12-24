import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PdfStatusBar } from "./PdfStatusBar";

describe("PdfStatusBar", () => {
  it("renders document title when provided", () => {
    render(<PdfStatusBar documentTitle="Test Document" currentPage={1} totalPages={10} />);

    expect(screen.getByText("Test Document")).toBeInTheDocument();
  });

  it("does not render document title when not provided", () => {
    render(<PdfStatusBar currentPage={1} totalPages={10} />);

    expect(screen.queryByText("Test Document")).not.toBeInTheDocument();
  });

  it("renders current page and total pages", () => {
    render(<PdfStatusBar currentPage={5} totalPages={10} />);

    expect(screen.getByText("Page 5 of 10")).toBeInTheDocument();
  });

  it("renders cursor position when provided", () => {
    render(<PdfStatusBar currentPage={1} totalPages={10} cursorPosition={{ x: 100, y: 200 }} />);

    expect(screen.getByText("Cursor: (100, 200)")).toBeInTheDocument();
  });

  it("does not render cursor position when not provided", () => {
    render(<PdfStatusBar currentPage={1} totalPages={10} />);

    expect(screen.queryByText("Cursor:")).not.toBeInTheDocument();
  });

  it("formats cursor position to integers", () => {
    render(<PdfStatusBar currentPage={1} totalPages={10} cursorPosition={{ x: 100.7, y: 200.3 }} />);

    expect(screen.getByText("Cursor: (101, 200)")).toBeInTheDocument();
  });
});