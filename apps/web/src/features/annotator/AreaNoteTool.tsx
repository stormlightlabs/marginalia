import type { Rect } from "marginalia-core";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { useCallback, useEffect, useRef, useState } from "react";

type AreaNoteData = { rect: Rect; page: number };

type AreaNoteToolProps = {
  viewport: PageViewport;
  pageNumber: number;
  onAreaNoteComplete?: (data: AreaNoteData) => void;
  isActive: boolean;
};

/**
 * AreaNoteTool - Allows users to drag-and-draw rectangular area notes
 *
 * This tool captures mouse drag events and converts viewport coordinates
 * to PDF page coordinates for storage.
 */
export function AreaNoteTool({ viewport, pageNumber, onAreaNoteComplete, isActive }: AreaNoteToolProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [currentPoint, setCurrentPoint] = useState<{ x: number; y: number } | null>(null);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isActive) return;

    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setIsDrawing(true);
    setStartPoint({ x, y });
    setCurrentPoint({ x, y });

    container.setPointerCapture(e.pointerId);
    e.preventDefault();
  }, [isActive]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawing || !startPoint) return;

    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setCurrentPoint({ x, y });
    e.preventDefault();
  }, [isDrawing, startPoint]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawing || !startPoint || !currentPoint) return;

    const container = containerRef.current;
    if (!container) return;

    const width = Math.abs(currentPoint.x - startPoint.x);
    const height = Math.abs(currentPoint.y - startPoint.y);

    if (width >= 10 && height >= 10) {
      const [pdfX1, pdfY1] = viewport.convertToPdfPoint(startPoint.x, startPoint.y);
      const [pdfX2, pdfY2] = viewport.convertToPdfPoint(currentPoint.x, currentPoint.y);

      const pdfRect: Rect = {
        x1: Math.min(pdfX1, pdfX2),
        y1: Math.min(pdfY1, pdfY2),
        x2: Math.max(pdfX1, pdfX2),
        y2: Math.max(pdfY1, pdfY2),
      };

      onAreaNoteComplete?.({ rect: pdfRect, page: pageNumber - 1 });
    }

    setIsDrawing(false);
    setStartPoint(null);
    setCurrentPoint(null);

    container.releasePointerCapture(e.pointerId);
    e.preventDefault();
  }, [isDrawing, startPoint, currentPoint, viewport, pageNumber, onAreaNoteComplete]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDrawing) {
        setIsDrawing(false);
        setStartPoint(null);
        setCurrentPoint(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawing]);

  const previewRect = startPoint && currentPoint
    ? {
      left: Math.min(startPoint.x, currentPoint.x),
      top: Math.min(startPoint.y, currentPoint.y),
      width: Math.abs(currentPoint.x - startPoint.x),
      height: Math.abs(currentPoint.y - startPoint.y),
    }
    : null;

  return (
    <div
      ref={containerRef}
      className="area-note-tool"
      style={{
        position: "absolute",
        inset: 0,
        cursor: isActive ? "crosshair" : "auto",
        pointerEvents: isActive ? "auto" : "none",
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}>
      {isDrawing && previewRect && (
        <div
          className="area-note-preview"
          style={{
            position: "absolute",
            left: previewRect.left,
            top: previewRect.top,
            width: previewRect.width,
            height: previewRect.height,
            border: "2px dashed #ffcc80",
            backgroundColor: "rgba(255, 204, 128, 0.1)",
            pointerEvents: "none",
          }} />
      )}
    </div>
  );
}
