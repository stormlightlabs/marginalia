/**
 * Coordinate conversion between PDF page space and viewport (screen) space.
 *
 * This module provides pure conversion utilities backed by PDF.js PageViewport semantics.
 *
 * **Coordinate Systems:**
 *
 * - **PDF space**: Origin at bottom-left of page, Y-axis points UP
 *   - Units: typically points (1/72 inch)
 *   - Stable across zoom/rotation
 *
 * - **Viewport space**: Origin at top-left of rendered page, Y-axis points DOWN
 *   - Units: pixels
 *   - Changes with zoom, rotation, and viewport transforms
 *
 * **Key invariants:**
 * - toPdfPoint(toViewportPoint(p)) H p (roundtrip within epsilon)
 * - Conversions account for rotation (0�, 90�, 180�, 270�)
 * - Conversions account for scale (zoom level)
 *
 * **Transform matrix format (PDF.js convention):**
 * [a, b, c, d, e, f] represents:
 * | a  c  e |   (sx * cos(�), -sy * sin(�), tx)
 * | b  d  f | = (sx * sin(�),  sy * cos(�), ty)
 * | 0  0  1 |   (0,            0,           1)
 *
 * Where:
 * - sx, sy: x and y scale factors (typically same, representing zoom)
 * - �: rotation angle
 * - tx, ty: translation offsets
 */

import type { Point } from "../domain";
import { EPSILON } from "./epsilon";
import { normalizeRect, type Rect2D } from "./rect";

/**
 * A viewport transform, compatible with PDF.js PageViewport.
 * Represents the transformation from PDF space to viewport space.
 */
export interface ViewportTransform {
  /**
   * The 2D transformation matrix: [a, b, c, d, e, f]
   * Transforms PDF coordinates to viewport coordinates.
   */
  transform: readonly [number, number, number, number, number, number];

  /**
   * Scale factor (zoom level). Typically same for x and y.
   */
  scale: number;

  /**
   * Rotation in degrees (0, 90, 180, or 270).
   */
  rotation: number;

  /**
   * Width of the viewport in pixels.
   */
  width: number;

  /**
   * Height of the viewport in pixels.
   */
  height: number;
}

/**
 * Apply a 2D transformation matrix to a point.
 * [a, b, c, d, e, f] transforms (x, y) to (a*x + c*y + e, b*x + d*y + f)
 */
function applyTransform(point: Point, matrix: readonly [number, number, number, number, number, number]): Point {
  const [a, b, c, d, e, f] = matrix;
  return { x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f };
}

/**
 * Compute the inverse of a 2D transformation matrix.
 * Returns null if the matrix is singular (determinant = 0).
 */
function invertTransform(
  matrix: readonly [number, number, number, number, number, number],
): [number, number, number, number, number, number] | null {
  const [a, b, c, d, e, f] = matrix;
  const det = a * d - b * c;

  if (Math.abs(det) < EPSILON) {
    return null;
  }

  const invDet = 1 / det;

  return [d * invDet, -b * invDet, -c * invDet, a * invDet, (c * f - d * e) * invDet, (b * e - a * f) * invDet];
}

/**
 * Convert a point from PDF page coordinates to viewport (screen) coordinates.
 *
 * @param point - Point in PDF space (origin at bottom-left, Y up)
 * @param viewport - Viewport transform
 * @returns Point in viewport space (origin at top-left, Y down)
 */
export function toViewportPoint(point: Point, viewport: ViewportTransform): Point {
  return applyTransform(point, viewport.transform);
}

/**
 * Convert a point from viewport (screen) coordinates to PDF page coordinates.
 *
 * @param point - Point in viewport space (origin at top-left, Y down)
 * @param viewport - Viewport transform
 * @returns Point in PDF space (origin at bottom-left, Y up)
 */
export function toPdfPoint(point: Point, viewport: ViewportTransform): Point {
  const inverse = invertTransform(viewport.transform);

  if (!inverse) {
    throw new Error("Cannot convert to PDF point: viewport transform is singular");
  }

  return applyTransform(point, inverse);
}

/**
 * Convert a rectangle from PDF page coordinates to viewport (screen) coordinates.
 *
 * Since rotation can change the orientation, we convert all four corners and
 * compute the bounding box in viewport space.
 *
 * @param rect - Rectangle in PDF space
 * @param viewport - Viewport transform
 * @returns Rectangle in viewport space (normalized)
 */
export function toViewportRect(rect: Rect2D, viewport: ViewportTransform): Rect2D {
  const { x, y, width, height } = normalizeRect(rect);

  const corners: Point[] = [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];

  const viewportCorners = corners.map(corner => toViewportPoint(corner, viewport));

  const xs = viewportCorners.map(p => p.x);
  const ys = viewportCorners.map(p => p.y);

  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);

  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * Convert a rectangle from viewport (screen) coordinates to PDF page coordinates.
 *
 * Since rotation can change the orientation, we convert all four corners and
 * compute the bounding box in PDF space.
 *
 * @param rect - Rectangle in viewport space
 * @param viewport - Viewport transform
 * @returns Rectangle in PDF space (normalized)
 */
export function toPdfRect(rect: Rect2D, viewport: ViewportTransform): Rect2D {
  const { x, y, width, height } = normalizeRect(rect);
  const corners: Point[] = [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];
  const pdfCorners = corners.map(corner => toPdfPoint(corner, viewport));

  const xs = pdfCorners.map(p => p.x);
  const ys = pdfCorners.map(p => p.y);

  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);

  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * Create a viewport transform from basic parameters.
 * This is a helper for testing and simple use cases.
 *
 * @param pageWidth - Width of the PDF page in points
 * @param pageHeight - Height of the PDF page in points
 * @param scale - Zoom scale (1.0 = 100%)
 * @param rotation - Rotation in degrees (0, 90, 180, 270)
 * @returns A viewport transform
 */
export function createViewport(
  pageWidth: number,
  pageHeight: number,
  scale: number,
  rotation: number,
): ViewportTransform {
  const normalizedRotation = ((rotation % 360) + 360) % 360;
  const angle = (normalizedRotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  let width: number;
  let height: number;
  let tx: number;
  let ty: number;

  switch (normalizedRotation) {
    case 0:
      width = pageWidth * scale;
      height = pageHeight * scale;
      tx = 0;
      ty = height;
      break;
    case 90:
      width = pageHeight * scale;
      height = pageWidth * scale;
      tx = 0;
      ty = 0;
      break;
    case 180:
      width = pageWidth * scale;
      height = pageHeight * scale;
      tx = width;
      ty = 0;
      break;
    case 270:
      width = pageHeight * scale;
      height = pageWidth * scale;
      tx = width;
      ty = height;
      break;
    default:
      throw new Error(`Unsupported rotation: ${rotation}. Must be 0, 90, 180, or 270.`);
  }

  const transform: [number, number, number, number, number, number] = [
    scale * cos,
    scale * sin,
    scale * -sin,
    scale * cos,
    tx,
    ty,
  ];

  if (normalizedRotation === 0 || normalizedRotation === 180) {
    transform[1] = -transform[1];
    transform[3] = -transform[3];
  } else {
    transform[0] = scale * -sin;
    transform[1] = scale * cos;
    transform[2] = scale * cos;
    transform[3] = scale * sin;
  }

  return { transform, scale, rotation: normalizedRotation, width, height };
}

/**
 * Apply a rotation to a point around the origin.
 *
 * @param point - Point to rotate
 * @param rotation - Rotation in degrees (0, 90, 180, 270)
 * @returns Rotated point
 */
export function applyRotation(point: Point, rotation: number): Point {
  const normalizedRotation = ((rotation % 360) + 360) % 360;
  const angle = (normalizedRotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

/**
 * Apply a uniform scale to a point.
 *
 * @param point - Point to scale
 * @param scale - Scale factor
 * @returns Scaled point
 */
export function applyScale(point: Point, scale: number): Point {
  return { x: point.x * scale, y: point.y * scale };
}

/**
 * Check if a viewport transform has a valid (invertible) transformation matrix.
 */
export function isValidViewport(viewport: ViewportTransform): boolean {
  const inverse = invertTransform(viewport.transform);
  return inverse !== null;
}
