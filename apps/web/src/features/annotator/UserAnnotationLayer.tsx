import type { Annotation, Rect } from "marginalia-core";
import { isAreaNoteAnnotation, isHighlightAnnotation } from "marginalia-core";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { useCallback, useEffect, useRef, useState } from "react";

// TODO: move to shared constants
const DEFAULT_HIGHLIGHT_COLOR = "#fff59d";
const DEFAULT_AREA_COLOR = "#ffcc80";

type UserAnnotationLayerProps = {
  viewport: PageViewport;
  pageNumber: number;
  annotations: Annotation[];
  selectedAnnotationId?: string | null;
  hoveredAnnotationId?: string | null;
  onAnnotationHover?: (annotationId: string | null) => void;
  onAnnotationClick?: (annotationId: string) => void;
  onAnnotationMove?: (annotationId: string, newRect: Rect) => void;
};

/**
 * UserAnnotationLayer - Renders user-created annotations (highlights, area notes)
 *
 * This layer sits on top of the PDF annotation layer and renders user-created
 * highlights and area notes in PDF coordinates.
 */
export function UserAnnotationLayer(
  {
    viewport,
    pageNumber,
    annotations,
    selectedAnnotationId,
    hoveredAnnotationId,
    onAnnotationHover,
    onAnnotationClick,
    onAnnotationMove,
  }: UserAnnotationLayerProps,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedAnnotationId, setDraggedAnnotationId] = useState<string | null>(null);
  const [dragStartPoint, setDragStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pageAnnotations = annotations.filter((ann) => {
      if (isHighlightAnnotation(ann)) {
        return ann.page === pageNumber - 1;
      }
      if (isAreaNoteAnnotation(ann)) {
        return ann.page === pageNumber - 1;
      }
      return false;
    });

    for (const annotation of pageAnnotations) {
      const isSelected = annotation.id === selectedAnnotationId;
      const isHovered = annotation.id === hoveredAnnotationId;
      const isDraggedAnnotation = annotation.id === draggedAnnotationId;
      const offset = isDraggedAnnotation ? dragOffset : { x: 0, y: 0 };

      if (isHighlightAnnotation(annotation)) {
        renderHighlight(ctx, annotation, viewport, isSelected, isHovered, offset);
      } else if (isAreaNoteAnnotation(annotation)) {
        renderAreaNote(ctx, annotation, viewport, isSelected, isHovered, offset);
      }
    }
  }, [viewport, pageNumber, annotations, selectedAnnotationId, hoveredAnnotationId, draggedAnnotationId, dragOffset]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const pageAnnotations = annotations.filter((ann) => {
      if (isHighlightAnnotation(ann)) {
        return ann.page === pageNumber - 1;
      }
      if (isAreaNoteAnnotation(ann)) {
        return ann.page === pageNumber - 1;
      }
      return false;
    });

    // TODO: only area notes are movable - implement for others
    for (const annotation of pageAnnotations) {
      if (isAreaNoteAnnotation(annotation) && annotation.id === selectedAnnotationId) {
        const [x1, y1] = viewport.convertToViewportPoint(annotation.rect.x1, annotation.rect.y1);
        const [x2, y2] = viewport.convertToViewportPoint(annotation.rect.x2, annotation.rect.y2);
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);

        if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
          setIsDragging(true);
          setDraggedAnnotationId(annotation.id);
          setDragStartPoint({ x, y });
          setDragOffset({ x: 0, y: 0 });
          canvas.setPointerCapture(e.pointerId);
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }
    }
  }, [annotations, pageNumber, viewport, selectedAnnotationId]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (isDragging && dragStartPoint) {
      setDragOffset({ x: x - dragStartPoint.x, y: y - dragStartPoint.y });
      e.preventDefault();
      return;
    }

    if (!onAnnotationHover) return;

    const pageAnnotations = annotations.filter((ann) => {
      if (isHighlightAnnotation(ann)) {
        return ann.page === pageNumber - 1;
      }
      if (isAreaNoteAnnotation(ann)) {
        return ann.page === pageNumber - 1;
      }
      return false;
    });

    for (const annotation of pageAnnotations) {
      if (isAreaNoteAnnotation(annotation)) {
        const [x1, y1] = viewport.convertToViewportPoint(annotation.rect.x1, annotation.rect.y1);
        const [x2, y2] = viewport.convertToViewportPoint(annotation.rect.x2, annotation.rect.y2);
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);

        if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
          onAnnotationHover(annotation.id);
          return;
        }
      }
    }

    onAnnotationHover(null);
  }, [isDragging, dragStartPoint, annotations, pageNumber, viewport, onAnnotationHover]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging || !draggedAnnotationId || !dragStartPoint || !onAnnotationMove) {
      setIsDragging(false);
      setDraggedAnnotationId(null);
      setDragStartPoint(null);
      setDragOffset({ x: 0, y: 0 });
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const annotation = annotations.find((ann) => ann.id === draggedAnnotationId);
    if (!annotation || !isAreaNoteAnnotation(annotation)) return;

    const [pdfOffsetX, pdfOffsetY] = viewport.convertToPdfPoint(dragOffset.x, dragOffset.y);
    const [pdfOriginX, pdfOriginY] = viewport.convertToPdfPoint(0, 0);
    const pdfDeltaX = pdfOffsetX - pdfOriginX;
    const pdfDeltaY = pdfOffsetY - pdfOriginY;

    const newRect: Rect = {
      x1: annotation.rect.x1 + pdfDeltaX,
      y1: annotation.rect.y1 + pdfDeltaY,
      x2: annotation.rect.x2 + pdfDeltaX,
      y2: annotation.rect.y2 + pdfDeltaY,
    };

    onAnnotationMove(draggedAnnotationId, newRect);

    setIsDragging(false);
    setDraggedAnnotationId(null);
    setDragStartPoint(null);
    setDragOffset({ x: 0, y: 0 });

    canvas.releasePointerCapture(e.pointerId);
    e.preventDefault();
  }, [isDragging, draggedAnnotationId, dragStartPoint, dragOffset, annotations, viewport, onAnnotationMove]);

  const handleMouseLeave = useCallback(() => {
    if (onAnnotationHover) {
      onAnnotationHover(null);
    }
  }, [onAnnotationHover]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDragging) {
        setIsDragging(false);
        setDraggedAnnotationId(null);
        setDragStartPoint(null);
        setDragOffset({ x: 0, y: 0 });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDragging]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) return;

    if (!onAnnotationClick) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const pageAnnotations = annotations.filter((ann) => {
      if (isHighlightAnnotation(ann)) {
        return ann.page === pageNumber - 1;
      }
      if (isAreaNoteAnnotation(ann)) {
        return ann.page === pageNumber - 1;
      }
      return false;
    });

    for (const annotation of pageAnnotations) {
      if (isAreaNoteAnnotation(annotation)) {
        const [x1, y1] = viewport.convertToViewportPoint(annotation.rect.x1, annotation.rect.y1);
        const [x2, y2] = viewport.convertToViewportPoint(annotation.rect.x2, annotation.rect.y2);
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);

        if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
          onAnnotationClick(annotation.id);
          e.stopPropagation();
          return;
        }
      }
    }
  }, [isDragging, annotations, pageNumber, viewport, onAnnotationClick]);

  return (
    <canvas
      ref={canvasRef}
      className="user-annotation-layer"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: onAnnotationHover || onAnnotationClick || onAnnotationMove ? "auto" : "none",
        cursor: isDragging ? "grabbing" : selectedAnnotationId ? "grab" : "default",
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick} />
  );
}

function renderHighlight(
  ctx: CanvasRenderingContext2D,
  annotation: Extract<Annotation, { type: "highlight" }>,
  viewport: PageViewport,
  isSelected: boolean,
  isHovered: boolean,
  offset: { x: number; y: number } = { x: 0, y: 0 },
): void {
  ctx.save();
  ctx.fillStyle = annotation.color || DEFAULT_HIGHLIGHT_COLOR;
  ctx.globalAlpha = isSelected || isHovered ? 0.5 : 0.35;

  if (annotation.quadPoints?.length) {
    for (const quad of annotation.quadPoints) {
      const [q1, q2, q3, q4] = quad;
      const [p1x, p1y] = viewport.convertToViewportPoint(q1.x, q1.y);
      const [p2x, p2y] = viewport.convertToViewportPoint(q2.x, q2.y);
      const [p3x, p3y] = viewport.convertToViewportPoint(q3.x, q3.y);
      const [p4x, p4y] = viewport.convertToViewportPoint(q4.x, q4.y);
      ctx.beginPath();
      ctx.moveTo(p1x + offset.x, p1y + offset.y);
      ctx.lineTo(p2x + offset.x, p2y + offset.y);
      ctx.lineTo(p3x + offset.x, p3y + offset.y);
      ctx.lineTo(p4x + offset.x, p4y + offset.y);
      ctx.closePath();
      ctx.fill();
    }
  } else if (annotation.rects?.length) {
    for (const rect of annotation.rects) {
      const [x1, y1] = viewport.convertToViewportPoint(rect.x1, rect.y1);
      const [x2, y2] = viewport.convertToViewportPoint(rect.x2, rect.y2);
      const width = Math.abs(x2 - x1);
      const height = Math.abs(y2 - y1);
      ctx.fillRect(Math.min(x1, x2) + offset.x, Math.min(y1, y2) + offset.y, width, height);
    }
  }

  ctx.restore();
}

/**
 * Renders an area note annotation
 */
function renderAreaNote(
  ctx: CanvasRenderingContext2D,
  annotation: Extract<Annotation, { type: "area-note" }>,
  viewport: PageViewport,
  isSelected: boolean,
  isHovered: boolean,
  offset: { x: number; y: number } = { x: 0, y: 0 },
): void {
  const color = annotation.color || DEFAULT_AREA_COLOR;
  const rect = annotation.rect;

  const [x1, y1] = viewport.convertToViewportPoint(rect.x1, rect.y1);
  const [x2, y2] = viewport.convertToViewportPoint(rect.x2, rect.y2);

  const width = Math.abs(x2 - x1);
  const height = Math.abs(y2 - y1);
  const x = Math.min(x1, x2) + offset.x;
  const y = Math.min(y1, y2) + offset.y;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = isSelected ? 3 : isHovered ? 2.5 : 2;
  ctx.strokeRect(x, y, width, height);

  ctx.globalAlpha = isSelected || isHovered ? 0.2 : 0.1;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);

  ctx.restore();

  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + 8, y + 8, 6, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}
