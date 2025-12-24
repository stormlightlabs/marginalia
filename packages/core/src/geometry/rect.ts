/**
 * Rectangle operations and normalization for PDF and viewport coordinates.
 *
 * Rectangles in PDF space and viewport space need careful handling:
 * - PDF space: origin at bottom-left, Y increases upward
 * - Viewport space: origin at top-left, Y increases downward
 * - Normalization ensures consistent min/max ordering and non-negative dimensions
 */

import { approxEqual, EPSILON } from "./epsilon";

/**
 * A rectangle in 2D space.
 * Convention: (x, y) is typically the top-left in viewport space, bottom-left in PDF space.
 */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A point in 2D space.
 */
export interface Point {
  x: number;
  y: number;
}

/**
 * Normalize a rectangle to ensure non-negative dimensions and consistent ordering.
 * If width or height are negative, adjust x/y and make them positive.
 *
 * Invariants after normalization:
 * - width >= 0
 * - height >= 0
 * - x <= x + width
 * - y <= y + height
 */
export function normalizeRect(rect: Rect): Rect {
  let { x, y, width, height } = rect;

  if (width < 0) {
    x = x + width;
    width = -width;
  }

  if (height < 0) {
    y = y + height;
    height = -height;
  }

  return { x, y, width, height };
}

/**
 * Create a rectangle from two corner points.
 * Automatically normalizes to handle any two opposite corners.
 */
export function rectFromPoints(p1: Point, p2: Point): Rect {
  return normalizeRect({ x: p1.x, y: p1.y, width: p2.x - p1.x, height: p2.y - p1.y });
}

/**
 * Get the four corners of a rectangle.
 * Returns: [topLeft, topRight, bottomRight, bottomLeft] in viewport convention.
 * For PDF space, interpret accordingly (bottomLeft, bottomRight, topRight, topLeft).
 */
export function getRectCorners(rect: Rect): [Point, Point, Point, Point] {
  const { x, y, width, height } = rect;
  return [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];
}

/**
 * Get the center point of a rectangle.
 */
export function getRectCenter(rect: Rect): Point {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

/**
 * Check if a point is inside a rectangle (inclusive of boundaries).
 */
export function rectContainsPoint(rect: Rect, point: Point, epsilon = EPSILON): boolean {
  const normalized = normalizeRect(rect);
  return (point.x >= normalized.x - epsilon
    && point.x <= normalized.x + normalized.width + epsilon
    && point.y >= normalized.y - epsilon
    && point.y <= normalized.y + normalized.height + epsilon);
}

/**
 * Check if two rectangles intersect.
 */
export function rectsIntersect(r1: Rect, r2: Rect, epsilon = EPSILON): boolean {
  const a = normalizeRect(r1);
  const b = normalizeRect(r2);

  return !(a.x + a.width < b.x - epsilon
    || b.x + b.width < a.x - epsilon
    || a.y + a.height < b.y - epsilon
    || b.y + b.height < a.y - epsilon);
}

/**
 * Get the intersection of two rectangles, or null if they don't intersect.
 */
export function rectIntersection(r1: Rect, r2: Rect, epsilon = EPSILON): Rect | null {
  const a = normalizeRect(r1);
  const b = normalizeRect(r2);

  if (!rectsIntersect(a, b, epsilon)) {
    return null;
  }

  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);

  return { x, y, width: x2 - x, height: y2 - y };
}

/**
 * Get the union (bounding box) of two rectangles.
 */
export function rectUnion(r1: Rect, r2: Rect): Rect {
  const a = normalizeRect(r1);
  const b = normalizeRect(r2);

  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const x2 = Math.max(a.x + a.width, b.x + b.width);
  const y2 = Math.max(a.y + a.height, b.y + b.height);

  return { x, y, width: x2 - x, height: y2 - y };
}

/**
 * Scale a rectangle by a factor, keeping its center fixed.
 */
export function scaleRect(rect: Rect, scale: number): Rect {
  const center = getRectCenter(rect);
  const newWidth = rect.width * scale;
  const newHeight = rect.height * scale;

  return { x: center.x - newWidth / 2, y: center.y - newHeight / 2, width: newWidth, height: newHeight };
}

/**
 * Expand or contract a rectangle by a margin on all sides.
 * Positive margin expands, negative contracts.
 */
export function expandRect(rect: Rect, margin: number): Rect {
  return { x: rect.x - margin, y: rect.y - margin, width: rect.width + 2 * margin, height: rect.height + 2 * margin };
}

/**
 * Check if two rectangles are approximately equal.
 */
export function rectsEqual(r1: Rect, r2: Rect, epsilon = EPSILON): boolean {
  return (approxEqual(r1.x, r2.x, epsilon)
    && approxEqual(r1.y, r2.y, epsilon)
    && approxEqual(r1.width, r2.width, epsilon)
    && approxEqual(r1.height, r2.height, epsilon));
}

/**
 * Get the area of a rectangle.
 */
export function getRectArea(rect: Rect): number {
  const normalized = normalizeRect(rect);
  return normalized.width * normalized.height;
}
