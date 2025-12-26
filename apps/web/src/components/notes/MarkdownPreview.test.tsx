import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarkdownPreview } from "./MarkdownPreview";

describe("MarkdownPreview", () => {
  it("should render basic markdown", () => {
    const content = "# Hello World\n\nThis is **bold** and *italic* text.";

    render(<MarkdownPreview content={content} />);

    expect(screen.getByText("Hello World")).toBeInTheDocument();
    expect(screen.getByText("bold")).toBeInTheDocument();
    expect(screen.getByText("italic")).toBeInTheDocument();
  });

  it("should render links", () => {
    const content = "[Click here](https://example.com)";

    render(<MarkdownPreview content={content} />);

    const link = screen.getByRole("link", { name: "Click here" });
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("should render code blocks", () => {
    const content = "Inline `code` and:\n\n```js\nconst x = 1;\n```";

    render(<MarkdownPreview content={content} />);

    expect(screen.getByText("code")).toBeInTheDocument();
    expect(screen.getByText("const x = 1;")).toBeInTheDocument();
  });

  it("should render GFM tables", () => {
    const content = `
| Header 1 | Header 2 |
|----------|----------|
| Cell 1   | Cell 2   |
    `.trim();

    render(<MarkdownPreview content={content} />);

    expect(screen.getByText("Header 1")).toBeInTheDocument();
    expect(screen.getByText("Cell 1")).toBeInTheDocument();
  });

  it("should render task lists", () => {
    const content = `
- [x] Completed task
- [ ] Incomplete task
    `.trim();

    const { container } = render(<MarkdownPreview content={content} />);

    const checkboxes = container.querySelectorAll("input[type=\"checkbox\"]");
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();
  });

  it("should render strikethrough", () => {
    const content = "This is ~~deleted~~ text";

    const { container } = render(<MarkdownPreview content={content} />);

    const del = container.querySelector("del");
    expect(del).toBeInTheDocument();
    expect(del).toHaveTextContent("deleted");
  });

  it("should accept custom className", () => {
    const content = "Test";

    const { container } = render(<MarkdownPreview content={content} className="custom-class" />);

    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass("custom-class");
  });
});
