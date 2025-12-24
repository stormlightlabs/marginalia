import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { DropTarget } from "./DropTarget";

describe("DropTarget", () => {
  test("renders children", () => {
    const mockOnFileDropped = vi.fn();
    const mockOnError = vi.fn();

    render(
      <DropTarget onFileDropped={mockOnFileDropped} onError={mockOnError}>
        <div>Test Content</div>
      </DropTarget>,
    );

    expect(screen.getByText("Test Content")).toBeInTheDocument();
  });

  test("shows drop indicator when dragging over", () => {
    const mockOnFileDropped = vi.fn();
    const mockOnError = vi.fn();

    render(
      <DropTarget onFileDropped={mockOnFileDropped} onError={mockOnError}>
        <div>Test Content</div>
      </DropTarget>,
    );

    const dropZone = screen.getByText("Test Content").parentElement;
    if (!dropZone) throw new Error("Drop zone not found");

    fireEvent.dragOver(dropZone, { dataTransfer: { files: [] } });

    expect(screen.getByText("Drop PDF here")).toBeInTheDocument();
  });

  test("hides drop indicator when drag leaves", () => {
    const mockOnFileDropped = vi.fn();
    const mockOnError = vi.fn();

    render(
      <DropTarget onFileDropped={mockOnFileDropped} onError={mockOnError}>
        <div>Test Content</div>
      </DropTarget>,
    );

    const dropZone = screen.getByText("Test Content").parentElement;
    if (!dropZone) throw new Error("Drop zone not found");

    fireEvent.dragOver(dropZone, { dataTransfer: { files: [] } });

    expect(screen.getByText("Drop PDF here")).toBeInTheDocument();

    fireEvent.dragLeave(dropZone, { dataTransfer: { files: [] } });

    expect(screen.queryByText("Drop PDF here")).not.toBeInTheDocument();
  });

  test("calls onFileDropped when PDF is dropped", () => {
    const mockOnFileDropped = vi.fn();
    const mockOnError = vi.fn();

    render(
      <DropTarget onFileDropped={mockOnFileDropped} onError={mockOnError}>
        <div>Test Content</div>
      </DropTarget>,
    );

    const dropZone = screen.getByText("Test Content").parentElement;
    if (!dropZone) throw new Error("Drop zone not found");

    const pdfFile = new File(["test"], "test.pdf", { type: "application/pdf" });

    fireEvent.drop(dropZone, { dataTransfer: { files: [pdfFile] } });

    expect(mockOnFileDropped).toHaveBeenCalledWith({ file: pdfFile });
    expect(mockOnError).not.toHaveBeenCalled();
  });

  test("calls onError when non-PDF file is dropped", () => {
    const mockOnFileDropped = vi.fn();
    const mockOnError = vi.fn();

    render(
      <DropTarget onFileDropped={mockOnFileDropped} onError={mockOnError}>
        <div>Test Content</div>
      </DropTarget>,
    );

    const dropZone = screen.getByText("Test Content").parentElement;
    if (!dropZone) throw new Error("Drop zone not found");

    const textFile = new File(["test"], "test.txt", { type: "text/plain" });

    fireEvent.drop(dropZone, { dataTransfer: { files: [textFile] } });

    expect(mockOnFileDropped).not.toHaveBeenCalled();
    expect(mockOnError).toHaveBeenCalledWith(expect.objectContaining({ message: "Please drop a PDF file" }));
  });

  test("hides drop indicator after successful drop", () => {
    const mockOnFileDropped = vi.fn();
    const mockOnError = vi.fn();

    render(
      <DropTarget onFileDropped={mockOnFileDropped} onError={mockOnError}>
        <div>Test Content</div>
      </DropTarget>,
    );

    const dropZone = screen.getByText("Test Content").parentElement;
    if (!dropZone) throw new Error("Drop zone not found");

    fireEvent.dragOver(dropZone, { dataTransfer: { files: [] } });

    expect(screen.getByText("Drop PDF here")).toBeInTheDocument();

    const pdfFile = new File(["test"], "test.pdf", { type: "application/pdf" });

    fireEvent.drop(dropZone, { dataTransfer: { files: [pdfFile] } });

    expect(screen.queryByText("Drop PDF here")).not.toBeInTheDocument();
  });

  test("selects first PDF when multiple files are dropped", () => {
    const mockOnFileDropped = vi.fn();
    const mockOnError = vi.fn();

    render(
      <DropTarget onFileDropped={mockOnFileDropped} onError={mockOnError}>
        <div>Test Content</div>
      </DropTarget>,
    );

    const dropZone = screen.getByText("Test Content").parentElement;
    if (!dropZone) throw new Error("Drop zone not found");

    const textFile = new File(["test"], "test.txt", { type: "text/plain" });
    const pdfFile = new File(["test"], "test.pdf", { type: "application/pdf" });

    fireEvent.drop(dropZone, { dataTransfer: { files: [textFile, pdfFile] } });

    expect(mockOnFileDropped).toHaveBeenCalledWith({ file: pdfFile });
    expect(mockOnError).not.toHaveBeenCalled();
  });
});
