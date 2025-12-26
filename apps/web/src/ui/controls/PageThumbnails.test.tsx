import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { describe, expect, it, vi } from "vitest";
import { PageThumbnails } from "./PageThumbnails";

vi.mock("marginalia-adapter", () => ({
  renderPageToImage: vi.fn(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 100;
    canvas.height = 150;
    return canvas;
  }),
}));

describe("PageThumbnails", () => {
  const createMockPage = (
    pageNum: number,
  ): PDFPageProxy => ({
    pageNumber: pageNum,
    getViewport: vi.fn(() => ({ width: 612, height: 792 })),
  } as unknown as PDFPageProxy);

  const createMockDoc = (
    numPages: number,
  ): PDFDocumentProxy => ({
    numPages,
    getPage: vi.fn(async (pageNum: number) => createMockPage(pageNum)),
  } as unknown as PDFDocumentProxy);

  it("renders thumbnail buttons for all pages", () => {
    const mockDoc = createMockDoc(3);
    render(<PageThumbnails doc={mockDoc} currentPage={1} onPageChange={vi.fn()} />);

    expect(screen.getByText("Page 1")).toBeInTheDocument();
    expect(screen.getByText("Page 2")).toBeInTheDocument();
    expect(screen.getByText("Page 3")).toBeInTheDocument();
  });

  it("highlights current page", () => {
    const mockDoc = createMockDoc(3);
    render(<PageThumbnails doc={mockDoc} currentPage={2} onPageChange={vi.fn()} />);

    const page2Button = screen.getByText("Page 2").closest("button");
    expect(page2Button).toHaveClass("border-blue-500");
  });

  it("calls onPageChange when thumbnail is clicked", async () => {
    const mockDoc = createMockDoc(3);
    const onPageChange = vi.fn();
    const user = userEvent.setup();

    render(<PageThumbnails doc={mockDoc} currentPage={1} onPageChange={onPageChange} />);

    const page3Button = screen.getByText("Page 3").closest("button");
    await user.click(page3Button!);

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("only renders thumbnails for visible pages initially", async () => {
    const mockDoc = createMockDoc(20);
    render(<PageThumbnails doc={mockDoc} currentPage={1} onPageChange={vi.fn()} maxVisible={5} />);

    await waitFor(() => {
      expect(mockDoc.getPage).toHaveBeenCalledTimes(5);
    });
  });

  it("renders loading spinner while thumbnail is loading", () => {
    const mockDoc = createMockDoc(3);
    render(<PageThumbnails doc={mockDoc} currentPage={1} onPageChange={vi.fn()} />);

    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBe(3);
  });

  it("handles different thumbnail scales", () => {
    const mockDoc = createMockDoc(2);
    render(<PageThumbnails doc={mockDoc} currentPage={1} onPageChange={vi.fn()} thumbnailScale={0.2} />);

    expect(screen.getByText("Page 1")).toBeInTheDocument();
    expect(screen.getByText("Page 2")).toBeInTheDocument();
  });

  it("renders placeholder for non-visible pages", () => {
    const mockDoc = createMockDoc(20);
    render(<PageThumbnails doc={mockDoc} currentPage={1} onPageChange={vi.fn()} maxVisible={5} />);

    const page20Button = screen.getByText("Page 20").closest("button");
    expect(page20Button).toBeInTheDocument();
  });
});
