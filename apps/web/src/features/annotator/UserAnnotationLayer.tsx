import type { Annotation } from "marginalia-core";
import { isAreaNoteAnnotation, isHighlightAnnotation } from "marginalia-core";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { useCallback, useEffect, useRef } from "react";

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
  }: UserAnnotationLayerProps,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

      if (isHighlightAnnotation(annotation)) {
        renderHighlight(ctx, annotation, viewport, isSelected, isHovered);
      } else if (isAreaNoteAnnotation(annotation)) {
        renderAreaNote(ctx, annotation, viewport, isSelected, isHovered);
      }
    }
  }, [viewport, pageNumber, annotations, selectedAnnotationId, hoveredAnnotationId]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onAnnotationHover) return;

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
          onAnnotationHover(annotation.id);
          return;
        }
      }
    }

    onAnnotationHover(null);
  }, [annotations, pageNumber, viewport, onAnnotationHover]);

  const handleMouseLeave = useCallback(() => {
    if (onAnnotationHover) {
      onAnnotationHover(null);
    }
  }, [onAnnotationHover]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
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
  }, [annotations, pageNumber, viewport, onAnnotationClick]);

  return (
    <canvas
      ref={canvasRef}
      className="user-annotation-layer"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: onAnnotationHover || onAnnotationClick ? "auto" : "none",
      }}
      onMouseMove={handleMouseMove}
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
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.lineTo(p4x, p4y);
      ctx.closePath();
      ctx.fill();
    }
  } else if (annotation.rects?.length) {
    for (const rect of annotation.rects) {
      const [x1, y1] = viewport.convertToViewportPoint(rect.x1, rect.y1);
      const [x2, y2] = viewport.convertToViewportPoint(rect.x2, rect.y2);
      const width = Math.abs(x2 - x1);
      const height = Math.abs(y2 - y1);
      ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), width, height);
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
): void {
  const color = annotation.color || DEFAULT_AREA_COLOR;
  const rect = annotation.rect;

  const [x1, y1] = viewport.convertToViewportPoint(rect.x1, rect.y1);
  const [x2, y2] = viewport.convertToViewportPoint(rect.x2, rect.y2);

  const width = Math.abs(x2 - x1);
  const height = Math.abs(y2 - y1);
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);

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
