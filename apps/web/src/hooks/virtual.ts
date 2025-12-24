import { useLayoutEffect, useMemo, useState } from "react";

type VirtualItem = { index: number; key: number; start: number; size: number };

type UseFixedVirtualizerArgs = {
  count: number;
  estimateSize: number;
  overscan?: number;
  getScrollElement: () => HTMLElement | null;
};

export function useFixedVirtualizer({ count, estimateSize, overscan = 3, getScrollElement }: UseFixedVirtualizerArgs) {
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);

  useLayoutEffect(() => {
    const el = getScrollElement();
    if (!el) return;

    let raf = 0;

    const read = () => {
      raf = 0;
      setScrollTop(el.scrollTop);
      setViewportHeight(el.clientHeight);
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(read);
    };

    read();
    el.addEventListener("scroll", onScroll, { passive: true });
    let ro: ResizeObserver | null = null;
    let onWindowResize: (() => void) | null = null;

    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => read());
      ro.observe(el);
    } else if (typeof window !== "undefined") {
      onWindowResize = () => read();
      window.addEventListener("resize", onWindowResize);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      if (onWindowResize) window.removeEventListener("resize", onWindowResize);
    };
  }, [getScrollElement]);

  const totalSize = estimateSize * count;

  const range = useMemo(() => {
    if (count === 0) return { startIndex: 0, endIndex: -1 };

    const startIndex = Math.max(0, Math.floor(scrollTop / estimateSize) - overscan);
    const endIndex = Math.min(count - 1, Math.ceil((scrollTop + viewportHeight) / estimateSize) + overscan);

    return { startIndex, endIndex };
  }, [count, scrollTop, viewportHeight, estimateSize, overscan]);

  const virtualItems = useMemo<VirtualItem[]>(() => {
    const items: VirtualItem[] = [];
    for (let i = range.startIndex; i <= range.endIndex; i++) {
      items.push({ index: i, key: i, start: i * estimateSize, size: estimateSize });
    }
    return items;
  }, [range.startIndex, range.endIndex, estimateSize]);

  return { totalSize, virtualItems };
}
