import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { docId } from "marginalia-core";
import type { RecentEntry } from "marginalia-core";
import { describe, expect, test, vi } from "vitest";
import { RecentList } from "./RecentList";

describe("RecentList", () => {
  const createTestEntry = (id: string, title: string): RecentEntry => ({
    docId: docId(id),
    source: { type: "bytes", bytes: new Uint8Array([1, 2, 3]), name: "test.pdf" },
    metadata: { title, authors: ["Test Author"], lastOpenedAt: new Date().toISOString(), pageCount: 10 },
    lastOpenedAt: new Date().toISOString(),
  });

  test("shows empty state when no entries", () => {
    const mockOnSelect = vi.fn();
    const mockOnRemove = vi.fn();

    render(<RecentList entries={[]} onSelect={mockOnSelect} onRemove={mockOnRemove} />);

    expect(screen.getByText("No recent documents")).toBeInTheDocument();
  });

  test("renders list of recent entries", () => {
    const entries = [createTestEntry("doc-1", "Document 1"), createTestEntry("doc-2", "Document 2")];

    const mockOnSelect = vi.fn();
    const mockOnRemove = vi.fn();

    render(<RecentList entries={entries} onSelect={mockOnSelect} onRemove={mockOnRemove} />);

    expect(screen.getByText("Document 1")).toBeInTheDocument();
    expect(screen.getByText("Document 2")).toBeInTheDocument();
    expect(screen.getAllByText("Test Author").length).toBe(2);
  });

  test("shows authors for each entry", () => {
    const entry: RecentEntry = {
      docId: docId("doc-1"),
      source: { type: "bytes", bytes: new Uint8Array([1, 2, 3]), name: "test.pdf" },
      metadata: {
        title: "Test Document",
        authors: ["Author One", "Author Two"],
        lastOpenedAt: new Date().toISOString(),
      },
      lastOpenedAt: new Date().toISOString(),
    };

    const mockOnSelect = vi.fn();
    const mockOnRemove = vi.fn();

    render(<RecentList entries={[entry]} onSelect={mockOnSelect} onRemove={mockOnRemove} />);

    expect(screen.getByText("Author One, Author Two")).toBeInTheDocument();
  });

  test("shows last opened date", () => {
    const entry = createTestEntry("doc-1", "Document 1");

    const mockOnSelect = vi.fn();
    const mockOnRemove = vi.fn();

    render(<RecentList entries={[entry]} onSelect={mockOnSelect} onRemove={mockOnRemove} />);

    expect(screen.getByText(/Last opened:/)).toBeInTheDocument();
  });

  test("calls onSelect when entry is clicked", async () => {
    const user = userEvent.setup();
    const entry = createTestEntry("doc-1", "Document 1");

    const mockOnSelect = vi.fn();
    const mockOnRemove = vi.fn();

    render(<RecentList entries={[entry]} onSelect={mockOnSelect} onRemove={mockOnRemove} />);

    await user.click(screen.getByText("Document 1"));

    expect(mockOnSelect).toHaveBeenCalledWith(entry);
    expect(mockOnRemove).not.toHaveBeenCalled();
  });

  test("calls onRemove when remove button is clicked", async () => {
    const user = userEvent.setup();
    const entry = createTestEntry("doc-1", "Document 1");

    const mockOnSelect = vi.fn();
    const mockOnRemove = vi.fn();

    render(<RecentList entries={[entry]} onSelect={mockOnSelect} onRemove={mockOnRemove} />);

    const removeButton = screen.getByTitle("Remove from recent");
    await user.click(removeButton);

    expect(mockOnRemove).toHaveBeenCalledWith("doc-1");
    expect(mockOnSelect).not.toHaveBeenCalled();
  });

  test("does not call onSelect when remove button is clicked", async () => {
    const user = userEvent.setup();
    const entry = createTestEntry("doc-1", "Document 1");

    const mockOnSelect = vi.fn();
    const mockOnRemove = vi.fn();

    render(<RecentList entries={[entry]} onSelect={mockOnSelect} onRemove={mockOnRemove} />);

    const removeButton = screen.getByTitle("Remove from recent");
    await user.click(removeButton);

    expect(mockOnSelect).not.toHaveBeenCalled();
  });

  test("renders multiple entries", () => {
    const entries = [
      createTestEntry("doc-1", "Document 1"),
      createTestEntry("doc-2", "Document 2"),
      createTestEntry("doc-3", "Document 3"),
    ];

    const mockOnSelect = vi.fn();
    const mockOnRemove = vi.fn();

    render(<RecentList entries={entries} onSelect={mockOnSelect} onRemove={mockOnRemove} />);

    expect(screen.getByText("Document 1")).toBeInTheDocument();
    expect(screen.getByText("Document 2")).toBeInTheDocument();
    expect(screen.getByText("Document 3")).toBeInTheDocument();
  });
});
