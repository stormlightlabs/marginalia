import type { QuadPoints, Rect } from "marginalia-core";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { useCallback, useEffect, useRef, useState } from "react";

interface TextSelection {
  text: string;
  quadPoints: QuadPoints[];
  rects: Rect[];
  page: number;
}

interface SelectionLayerProps {
  viewport: PageViewport;
  pageNumber: number;
  onSelectionComplete?: (selection: TextSelection) => void;
}

/**
 * SelectionLayer - Captures text selection and converts to PDF coordinates
 *
 * This layer sits on top of the text layer and captures user text selections,
 * converting them from viewport coordinates to PDF page coordinates for storage.
 */
export function SelectionLayer({ viewport, pageNumber, onSelectionComplete }: SelectionLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);

  const handleSelectionChange = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !ref.current) {
      setIsSelecting(false);
      return;
    }

    const range = selection.getRangeAt(0);
    const container = ref.current.parentElement;
    if (!container) return;

    if (!container.contains(range.commonAncestorContainer)) {
      return;
    }

    setIsSelecting(true);

    const text = selection.toString().trim();
    if (!text) {
      setIsSelecting(false);
      return;
    }

    try {
      const rects: Rect[] = [];
      const quadPoints: QuadPoints[] = [];

      const rangeRects = range.getClientRects();
      const containerRect = container.getBoundingClientRect();

      for (let i = 0; i < rangeRects.length; i++) {
        const rangeRect = rangeRects[i];

        const viewportX = rangeRect.left - containerRect.left;
        const viewportY = rangeRect.top - containerRect.top;
        const viewportX2 = rangeRect.right - containerRect.left;
        const viewportY2 = rangeRect.bottom - containerRect.top;

        const [pdfX1, pdfY1] = viewport.convertToPdfPoint(viewportX, viewportY);
        const [pdfX2, pdfY2] = viewport.convertToPdfPoint(viewportX2, viewportY);
        const [pdfX3, pdfY3] = viewport.convertToPdfPoint(viewportX2, viewportY2);
        const [pdfX4, pdfY4] = viewport.convertToPdfPoint(viewportX, viewportY2);

        const rect: Rect = {
          x1: Math.min(pdfX1, pdfX2, pdfX3, pdfX4),
          y1: Math.min(pdfY1, pdfY2, pdfY3, pdfY4),
          x2: Math.max(pdfX1, pdfX2, pdfX3, pdfX4),
          y2: Math.max(pdfY1, pdfY2, pdfY3, pdfY4),
        };
        rects.push(rect);

        const quad: QuadPoints = [{ x: pdfX4, y: pdfY4 }, { x: pdfX3, y: pdfY3 }, { x: pdfX2, y: pdfY2 }, {
          x: pdfX1,
          y: pdfY1,
        }];
        quadPoints.push(quad);
      }

      if (rects.length > 0) {
        const textSelection: TextSelection = { text, quadPoints, rects, page: pageNumber - 1 };

        onSelectionComplete?.(textSelection);
      }
    } catch (error) {
      console.error("Failed to process text selection:", error);
    }
  }, [viewport, pageNumber, onSelectionComplete]);

  useEffect(() => {
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, [handleSelectionChange]);

  return (
    <div
      ref={ref}
      className="selection-layer"
      style={{ position: "absolute", inset: 0, pointerEvents: isSelecting ? "none" : "auto" }} />
  );
}
