/**
 * Tests for keyboard shortcuts hook
 */

import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, type Mock, test, vi } from "vitest";
import { type ToolChangeFn, useKeyboardShortcuts } from "./useKeyboardShortcuts";

vi.mock(
  "./store",
  () => ({
    useAppStore: vi.fn(() => null),
    useAppStoreActions: vi.fn(() => ({ deleteAnnotation: vi.fn(), selectAnnotation: vi.fn() })),
  }),
);

describe("useKeyboardShortcuts", () => {
  let mockOnToolChange: Mock<ToolChangeFn>;
  let mockOnCancelOperation: Mock<() => void>;

  beforeEach(() => {
    mockOnToolChange = vi.fn();
    mockOnCancelOperation = vi.fn();
  });

  const simulateKeyPress = (key: string, modifiers: { ctrl?: boolean; meta?: boolean; shift?: boolean } = {}) => {
    const event = new KeyboardEvent("keydown", {
      key,
      ctrlKey: modifiers.ctrl,
      metaKey: modifiers.meta,
      shiftKey: modifiers.shift,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(event);
    return event;
  };

  test("S key switches to Select tool", () => {
    renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange }));

    const event = simulateKeyPress("s");
    expect(mockOnToolChange).toHaveBeenCalledWith("select");
    expect(event.defaultPrevented).toBe(true);
  });

  test("A key switches to Area Note tool", () => {
    renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange }));

    const event = simulateKeyPress("a");
    expect(mockOnToolChange).toHaveBeenCalledWith("area-note");
    expect(event.defaultPrevented).toBe(true);
  });

  test("Escape key cancels operation", () => {
    renderHook(() => useKeyboardShortcuts({ onCancelOperation: mockOnCancelOperation }));

    const event = simulateKeyPress("Escape");
    expect(mockOnCancelOperation).toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
  });

  test("uppercase S also works", () => {
    renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange }));

    simulateKeyPress("S");
    expect(mockOnToolChange).toHaveBeenCalledWith("select");
  });

  test("uppercase A also works", () => {
    renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange }));

    simulateKeyPress("A");
    expect(mockOnToolChange).toHaveBeenCalledWith("area-note");
  });

  test("Cmd+Z triggers (placeholder for undo)", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    renderHook(() => useKeyboardShortcuts());

    const event = simulateKeyPress("z", { meta: true });
    expect(event.defaultPrevented).toBe(true);
    expect(consoleSpy).toHaveBeenCalledWith("Undo - not yet implemented");

    consoleSpy.mockRestore();
  });

  test("Ctrl+Z triggers (placeholder for undo)", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    renderHook(() => useKeyboardShortcuts());

    const event = simulateKeyPress("z", { ctrl: true });
    expect(event.defaultPrevented).toBe(true);
    expect(consoleSpy).toHaveBeenCalledWith("Undo - not yet implemented");

    consoleSpy.mockRestore();
  });

  test("Cmd+Shift+Z triggers (placeholder for redo)", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    renderHook(() => useKeyboardShortcuts());

    const event = simulateKeyPress("z", { meta: true, shift: true });
    expect(event.defaultPrevented).toBe(true);
    expect(consoleSpy).toHaveBeenCalledWith("Redo - not yet implemented");

    consoleSpy.mockRestore();
  });

  test("shortcuts are disabled when enabled=false", () => {
    renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange, enabled: false }));

    simulateKeyPress("s");
    expect(mockOnToolChange).not.toHaveBeenCalled();
  });

  test("shortcuts are ignored when typing in input", () => {
    renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange }));

    const input = document.createElement("input");
    document.body.appendChild(input);

    const event = new KeyboardEvent("keydown", { key: "s", bubbles: true, cancelable: true });
    Object.defineProperty(event, "target", { value: input, enumerable: true });
    document.dispatchEvent(event);

    expect(mockOnToolChange).not.toHaveBeenCalled();

    document.body.removeChild(input);
  });

  test("shortcuts are ignored when typing in textarea", () => {
    renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange }));

    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);

    const event = new KeyboardEvent("keydown", { key: "s", bubbles: true, cancelable: true });
    Object.defineProperty(event, "target", { value: textarea, enumerable: true });
    document.dispatchEvent(event);

    expect(mockOnToolChange).not.toHaveBeenCalled();

    document.body.removeChild(textarea);
  });

  test("shortcuts are ignored in contentEditable elements", () => {
    renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange }));

    const div = document.createElement("div");
    div.setAttribute("contenteditable", "true");
    document.body.appendChild(div);

    const event = new KeyboardEvent("keydown", { key: "s", bubbles: true, cancelable: true });
    Object.defineProperty(event, "target", { value: div, enumerable: true });
    document.dispatchEvent(event);

    expect(mockOnToolChange).not.toHaveBeenCalled();

    document.body.removeChild(div);
  });

  test("hook cleans up event listeners on unmount", () => {
    const removeEventListenerSpy = vi.spyOn(document, "removeEventListener");

    const { unmount } = renderHook(() => useKeyboardShortcuts({ onToolChange: mockOnToolChange }));

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith("keydown", expect.any(Function));

    removeEventListenerSpy.mockRestore();
  });
});
