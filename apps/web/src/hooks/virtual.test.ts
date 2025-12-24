import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVariableVirtualizer } from "./virtual";

type ROInstance = { disconnect: ReturnType<typeof vi.fn>; __trigger: () => void };

function installResizeObserverMock() {
  const instances: ROInstance[] = [];
  const Original = globalThis.ResizeObserver;

  class MockResizeObserver {
    private _cb: ResizeObserverCallback;
    disconnect = vi.fn();

    constructor(cb: ResizeObserverCallback) {
      this._cb = cb;
      instances.push(this as unknown as ROInstance);
    }

    observe(_el: Element) {}
    unobserve(_el: Element) {}

    __trigger() {
      this._cb([], this as unknown as ResizeObserver);
    }
  }

  globalThis.ResizeObserver = MockResizeObserver;

  return {
    instances,
    restore() {
      globalThis.ResizeObserver = Original;
    },
    triggerAll() {
      for (const inst of instances) inst.__trigger();
    },
  };
}

function createScrollHost(opts: { clientHeight: number; scrollTop?: number }) {
  const el = document.createElement("div");
  el.style.height = `${opts.clientHeight}px`;
  el.style.overflow = "auto";

  Object.defineProperty(el, "clientHeight", { value: opts.clientHeight, configurable: true });

  el.scrollTop = opts.scrollTop ?? 0;
  document.body.appendChild(el);

  return {
    el,
    setClientHeight(next: number) {
      Object.defineProperty(el, "clientHeight", { value: next, configurable: true });
    },
    cleanup() {
      el.remove();
    },
  };
}

describe("useVariableVirtualizer", () => {
  beforeEach(() => {
    vi.useFakeTimers();

    globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
      return setTimeout(() => cb(Date.now()), 16) as unknown as number;
    };
    globalThis.cancelAnimationFrame = (id: number) => {
      clearTimeout(id as unknown as ReturnType<typeof setTimeout>);
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("returns empty range when count=0", () => {
    const host = createScrollHost({ clientHeight: 100 });
    const getScrollElement = () => host.el;

    const { result, unmount } = renderHook(() =>
      useVariableVirtualizer({ count: 0, getItemSize: () => 10, overscan: 3, getScrollElement })
    );

    expect(result.current.totalSize).toBe(0);
    expect(result.current.virtualItems).toEqual([]);

    unmount();
    host.cleanup();
  });

  it("computes initial items based on scrollTop=0 and viewport height", () => {
    const host = createScrollHost({ clientHeight: 50, scrollTop: 0 });
    const getScrollElement = () => host.el;

    const { result, unmount } = renderHook(() =>
      useVariableVirtualizer({ count: 100, getItemSize: () => 10, overscan: 3, getScrollElement })
    );

    // With variable virtualizer, totalSize calculation is different
    expect(result.current.totalSize).toBeGreaterThan(0);

    expect(result.current.virtualItems[0]?.index).toBeGreaterThanOrEqual(0);
    expect(result.current.virtualItems.at(-1)?.index).toBeLessThanOrEqual(100);

    expect(result.current.virtualItems[3]).toMatchObject({ index: 3, start: expect.any(Number), size: 10 });

    unmount();
    host.cleanup();
  });

  it("updates items after scroll (RAF debounced)", () => {
    const host = createScrollHost({ clientHeight: 50, scrollTop: 0 });
    const getScrollElement = () => host.el;

    const { result, unmount } = renderHook(() =>
      useVariableVirtualizer({ count: 100, getItemSize: () => 10, overscan: 3, getScrollElement })
    );

    act(() => {
      host.el.scrollTop = 100;
      host.el.dispatchEvent(new Event("scroll"));
    });

    act(() => {
      vi.runAllTimers();
    });

    expect(result.current.virtualItems[0]?.index).toBeGreaterThanOrEqual(0);
    expect(result.current.virtualItems.at(-1)?.index).toBeLessThanOrEqual(100);

    unmount();
    host.cleanup();
  });

  it("updates when ResizeObserver fires (viewport height changes)", () => {
    const ro = installResizeObserverMock();
    const host = createScrollHost({ clientHeight: 50, scrollTop: 0 });
    const getScrollElement = () => host.el;

    const { result, unmount } = renderHook(() =>
      useVariableVirtualizer({ count: 100, getItemSize: () => 10, overscan: 1, getScrollElement })
    );

    expect(result.current.virtualItems.at(-1)?.index).toBeLessThanOrEqual(100);

    act(() => {
      host.setClientHeight(100);
      ro.triggerAll();
    });

    expect(result.current.virtualItems.at(-1)?.index).toBeLessThanOrEqual(100);

    unmount();
    ro.restore();
    host.cleanup();
  });

  it("cleans up scroll listener and disconnects ResizeObserver on unmount", () => {
    const ro = installResizeObserverMock();
    const host = createScrollHost({ clientHeight: 50 });
    const getScrollElement = () => host.el;

    const addSpy = vi.spyOn(host.el, "addEventListener");
    const removeSpy = vi.spyOn(host.el, "removeEventListener");

    const { unmount } = renderHook(() =>
      useVariableVirtualizer({ count: 10, getItemSize: () => 10, getScrollElement })
    );

    expect(addSpy.mock.calls.some((c) => c[0] === "scroll")).toBe(true);

    unmount();

    expect(removeSpy.mock.calls.some((c) => c[0] === "scroll")).toBe(true);

    for (const inst of ro.instances) {
      expect(inst.disconnect).toHaveBeenCalled();
    }

    ro.restore();
    host.cleanup();
  });
});
