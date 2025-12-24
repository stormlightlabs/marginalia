import { useCallback, useLayoutEffect, useMemo, useState } from "react";

type VirtualItem = { index: number; key: number; start: number; size: number };

type UseVariableVirtualizerArgs = {
  count: number;
  getItemSize: (index: number) => number;
  overscan?: number;
  getScrollElement: () => HTMLElement | null;
  gap?: number;
};

export function useVariableVirtualizer(
  { count, getItemSize, overscan = 3, getScrollElement, gap = 16 }: UseVariableVirtualizerArgs,
) {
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

  const itemPositions = useMemo(() => {
    const positions: number[] = [];
    let currentPos = 0;

    for (let i = 0; i < count; i++) {
      positions[i] = currentPos;
      currentPos += getItemSize(i) + gap;
    }

    return positions;
  }, [count, getItemSize, gap]);

  const totalSize = itemPositions.length > 0
    ? itemPositions[itemPositions.length - 1] + getItemSize(count - 1) + gap
    : 0;

  const range = useMemo(() => {
    if (count === 0) return { startIndex: 0, endIndex: -1 };

    let startIndex = 0;
    let low = 0;
    let high = itemPositions.length - 1;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (itemPositions[mid] <= scrollTop) {
        startIndex = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    startIndex = Math.max(0, startIndex - overscan);

    let endIndex = startIndex;
    let endPos = itemPositions[endIndex] + getItemSize(endIndex) + gap;

    while (endIndex < count - 1 && endPos < scrollTop + viewportHeight + overscan * 500) {
      endIndex++;
      if (endIndex < itemPositions.length) {
        endPos = itemPositions[endIndex] + getItemSize(endIndex) + gap;
      }
    }

    endIndex = Math.min(count - 1, endIndex + overscan);

    return { startIndex, endIndex };
  }, [count, scrollTop, viewportHeight, itemPositions, getItemSize, overscan, gap]);

  const virtualItems = useMemo<VirtualItem[]>(() => {
    const items: VirtualItem[] = [];
    for (let i = range.startIndex; i <= range.endIndex; i++) {
      items.push({ index: i, key: i, start: itemPositions[i], size: getItemSize(i) });
    }
    return items;
  }, [range.startIndex, range.endIndex, itemPositions, getItemSize]);

  const scrollToIndex = useCallback((index: number) => {
    const element = getScrollElement();
    if (!element || index < 0 || index >= count) return;

    const targetPosition = itemPositions[index];
    element.scrollTo({ top: targetPosition, behavior: "smooth" });
  }, [getScrollElement, count, itemPositions]);

  return { totalSize, virtualItems, scrollToIndex };
}
