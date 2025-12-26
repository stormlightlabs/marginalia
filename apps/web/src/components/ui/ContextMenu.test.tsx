import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ContextMenu, type ContextMenuItem } from "./ContextMenu";

describe("ContextMenu", () => {
  it("should render menu items", () => {
    const items: ContextMenuItem[] = [{ label: "Edit", icon: "i-bi-pencil", onClick: vi.fn() }, {
      label: "Delete",
      icon: "i-bi-trash",
      onClick: vi.fn(),
      danger: true,
    }];

    const onClose = vi.fn();

    render(<ContextMenu x={100} y={100} items={items} onClose={onClose} />);

    expect(screen.getByText("Edit")).toBeInTheDocument();
    expect(screen.getByText("Delete")).toBeInTheDocument();
  });

  it("should call onClick when menu item is clicked", async () => {
    const onClick = vi.fn();
    const items: ContextMenuItem[] = [{ label: "Test Action", onClick }];

    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<ContextMenu x={100} y={100} items={items} onClose={onClose} />);

    await user.click(screen.getByText("Test Action"));

    expect(onClick).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("should not call onClick for disabled items", async () => {
    const onClick = vi.fn();
    const items: ContextMenuItem[] = [{ label: "Disabled Action", onClick, disabled: true }];

    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<ContextMenu x={100} y={100} items={items} onClose={onClose} />);

    const button = screen.getByText("Disabled Action");
    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("should render separators", () => {
    const items: ContextMenuItem[] = [{ label: "Action 1", onClick: vi.fn() }, { separator: true }, {
      label: "Action 2",
      onClick: vi.fn(),
    }];

    const { container } = render(<ContextMenu x={100} y={100} items={items} onClose={vi.fn()} />);

    const separator = container.querySelector(".border-t");
    expect(separator).toBeInTheDocument();
  });

  it("should close on Escape key", async () => {
    const items: ContextMenuItem[] = [{ label: "Test", onClick: vi.fn() }];

    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<ContextMenu x={100} y={100} items={items} onClose={onClose} />);

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledOnce();
  });
});
