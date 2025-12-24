import { describe, expect, it } from "vitest";
import { approxEqual, EPSILON } from "../../src/geometry/epsilon";
import {
  applyRotation,
  applyScale,
  createViewport,
  isValidViewport,
  toPdfPoint,
  toPdfRect,
  toViewportPoint,
  toViewportRect,
  type ViewportTransform,
} from "../../src/geometry/pdf-viewport";
import { type Point, type Rect, rectsEqual } from "../../src/geometry/rect";

describe("pdf-viewport", () => {
  describe("createViewport", () => {
    it("should create viewport with no rotation and unit scale", () => {
      const viewport = createViewport(612, 792, 1, 0);

      expect(viewport.width).toBe(612);
      expect(viewport.height).toBe(792);
      expect(viewport.scale).toBe(1);
      expect(viewport.rotation).toBe(0);
      expect(isValidViewport(viewport)).toBe(true);
    });

    it("should create viewport with 2x scale", () => {
      const viewport = createViewport(612, 792, 2, 0);
      expect(viewport.width).toBe(1224);
      expect(viewport.height).toBe(1584);
      expect(viewport.scale).toBe(2);
    });

    it("should handle 90-degree rotation", () => {
      const viewport = createViewport(612, 792, 1, 90);
      expect(viewport.width).toBe(792);
      expect(viewport.height).toBe(612);
      expect(viewport.rotation).toBe(90);
    });

    it("should handle 180-degree rotation", () => {
      const viewport = createViewport(612, 792, 1, 180);

      expect(viewport.width).toBe(612);
      expect(viewport.height).toBe(792);
      expect(viewport.rotation).toBe(180);
    });

    it("should handle 270-degree rotation", () => {
      const viewport = createViewport(612, 792, 1, 270);
      expect(viewport.width).toBe(792);
      expect(viewport.height).toBe(612);
      expect(viewport.rotation).toBe(270);
    });

    it("should normalize rotation values", () => {
      const viewport = createViewport(612, 792, 1, 450);
      expect(viewport.rotation).toBe(90);
    });

    it("should handle negative rotation values", () => {
      const viewport = createViewport(612, 792, 1, -90);
      expect(viewport.rotation).toBe(270);
    });
  });

  describe("point conversions - roundtrip", () => {
    const pageWidth = 612;
    const pageHeight = 792;

    it("should roundtrip points with no rotation and unit scale", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1, 0);
      const testPoints: Point[] = [{ x: 0, y: 0 }, { x: pageWidth, y: 0 }, { x: pageWidth, y: pageHeight }, {
        x: 0,
        y: pageHeight,
      }, { x: 306, y: 396 }];

      testPoints.forEach(pdfPoint => {
        const viewportPoint = toViewportPoint(pdfPoint, viewport);
        const roundtrip = toPdfPoint(viewportPoint, viewport);

        expect(approxEqual(roundtrip.x, pdfPoint.x, EPSILON)).toBe(true);
        expect(approxEqual(roundtrip.y, pdfPoint.y, EPSILON)).toBe(true);
      });
    });

    it("should roundtrip points with 2x scale", () => {
      const viewport = createViewport(pageWidth, pageHeight, 2, 0);
      const testPoints: Point[] = [{ x: 0, y: 0 }, { x: pageWidth, y: pageHeight }, { x: 306, y: 396 }, {
        x: 100,
        y: 200,
      }];

      testPoints.forEach(pdfPoint => {
        const viewportPoint = toViewportPoint(pdfPoint, viewport);
        const roundtrip = toPdfPoint(viewportPoint, viewport);

        expect(approxEqual(roundtrip.x, pdfPoint.x, EPSILON)).toBe(true);
        expect(approxEqual(roundtrip.y, pdfPoint.y, EPSILON)).toBe(true);
      });
    });

    it("should roundtrip points with 90-degree rotation", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1, 90);
      const testPoints: Point[] = [{ x: 0, y: 0 }, { x: pageWidth, y: 0 }, { x: pageWidth, y: pageHeight }, {
        x: 0,
        y: pageHeight,
      }, { x: 306, y: 396 }];

      testPoints.forEach(pdfPoint => {
        const viewportPoint = toViewportPoint(pdfPoint, viewport);
        const roundtrip = toPdfPoint(viewportPoint, viewport);

        expect(approxEqual(roundtrip.x, pdfPoint.x, EPSILON)).toBe(true);
        expect(approxEqual(roundtrip.y, pdfPoint.y, EPSILON)).toBe(true);
      });
    });

    it("should roundtrip points with 180-degree rotation", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1, 180);
      const testPoints: Point[] = [{ x: 0, y: 0 }, { x: pageWidth, y: pageHeight }, { x: 306, y: 396 }];

      testPoints.forEach(pdfPoint => {
        const viewportPoint = toViewportPoint(pdfPoint, viewport);
        const roundtrip = toPdfPoint(viewportPoint, viewport);

        expect(approxEqual(roundtrip.x, pdfPoint.x, EPSILON)).toBe(true);
        expect(approxEqual(roundtrip.y, pdfPoint.y, EPSILON)).toBe(true);
      });
    });

    it("should roundtrip points with 270-degree rotation", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1, 270);
      const testPoints: Point[] = [{ x: 0, y: 0 }, { x: pageWidth, y: pageHeight }, { x: 306, y: 396 }];

      testPoints.forEach(pdfPoint => {
        const viewportPoint = toViewportPoint(pdfPoint, viewport);
        const roundtrip = toPdfPoint(viewportPoint, viewport);

        expect(approxEqual(roundtrip.x, pdfPoint.x, EPSILON)).toBe(true);
        expect(approxEqual(roundtrip.y, pdfPoint.y, EPSILON)).toBe(true);
      });
    });

    it("should roundtrip points with rotation and scale combined", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1.5, 90);
      const testPoints: Point[] = [{ x: 0, y: 0 }, { x: pageWidth, y: pageHeight }, { x: 306, y: 396 }, {
        x: 100,
        y: 200,
      }];

      testPoints.forEach(pdfPoint => {
        const viewportPoint = toViewportPoint(pdfPoint, viewport);
        const roundtrip = toPdfPoint(viewportPoint, viewport);

        expect(approxEqual(roundtrip.x, pdfPoint.x, EPSILON)).toBe(true);
        expect(approxEqual(roundtrip.y, pdfPoint.y, EPSILON)).toBe(true);
      });
    });
  });

  describe("rectangle conversions - roundtrip", () => {
    const pageWidth = 612;
    const pageHeight = 792;

    it("should roundtrip rects with no rotation and unit scale", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1, 0);
      const testRects: Rect[] = [{ x: 0, y: 0, width: 100, height: 100 }, { x: 50, y: 50, width: 200, height: 150 }, {
        x: 100,
        y: 200,
        width: 50,
        height: 75,
      }];

      testRects.forEach(pdfRect => {
        const viewportRect = toViewportRect(pdfRect, viewport);
        const roundtrip = toPdfRect(viewportRect, viewport);

        expect(rectsEqual(roundtrip, pdfRect, EPSILON)).toBe(true);
      });
    });

    it("should roundtrip rects with 2x scale", () => {
      const viewport = createViewport(pageWidth, pageHeight, 2, 0);
      const testRects: Rect[] = [{ x: 0, y: 0, width: 100, height: 100 }, { x: 50, y: 50, width: 200, height: 150 }];

      testRects.forEach(pdfRect => {
        const viewportRect = toViewportRect(pdfRect, viewport);
        const roundtrip = toPdfRect(viewportRect, viewport);

        expect(rectsEqual(roundtrip, pdfRect, EPSILON)).toBe(true);
      });
    });

    it("should roundtrip rects with 90-degree rotation", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1, 90);
      const testRects: Rect[] = [{ x: 100, y: 100, width: 200, height: 150 }, { x: 0, y: 0, width: 50, height: 50 }];

      testRects.forEach(pdfRect => {
        const viewportRect = toViewportRect(pdfRect, viewport);
        const roundtrip = toPdfRect(viewportRect, viewport);

        expect(rectsEqual(roundtrip, pdfRect, EPSILON * 10)).toBe(true);
      });
    });

    it("should roundtrip rects with 180-degree rotation", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1, 180);
      const testRects: Rect[] = [{ x: 100, y: 100, width: 200, height: 150 }, { x: 0, y: 0, width: 50, height: 50 }];

      testRects.forEach(pdfRect => {
        const viewportRect = toViewportRect(pdfRect, viewport);
        const roundtrip = toPdfRect(viewportRect, viewport);

        expect(rectsEqual(roundtrip, pdfRect, EPSILON * 10)).toBe(true);
      });
    });

    it("should roundtrip rects with 270-degree rotation", () => {
      const viewport = createViewport(pageWidth, pageHeight, 1, 270);
      const testRects: Rect[] = [{ x: 100, y: 100, width: 200, height: 150 }, { x: 0, y: 0, width: 50, height: 50 }];

      testRects.forEach(pdfRect => {
        const viewportRect = toViewportRect(pdfRect, viewport);
        const roundtrip = toPdfRect(viewportRect, viewport);

        expect(rectsEqual(roundtrip, pdfRect, EPSILON * 10)).toBe(true);
      });
    });
  });

  describe("applyRotation", () => {
    it("should rotate point by 90 degrees", () => {
      const point: Point = { x: 1, y: 0 };
      const rotated = applyRotation(point, 90);

      expect(approxEqual(rotated.x, 0, EPSILON)).toBe(true);
      expect(approxEqual(rotated.y, 1, EPSILON)).toBe(true);
    });

    it("should rotate point by 180 degrees", () => {
      const point: Point = { x: 1, y: 0 };
      const rotated = applyRotation(point, 180);

      expect(approxEqual(rotated.x, -1, EPSILON)).toBe(true);
      expect(approxEqual(rotated.y, 0, EPSILON)).toBe(true);
    });

    it("should rotate point by 270 degrees", () => {
      const point: Point = { x: 1, y: 0 };
      const rotated = applyRotation(point, 270);

      expect(approxEqual(rotated.x, 0, EPSILON)).toBe(true);
      expect(approxEqual(rotated.y, -1, EPSILON)).toBe(true);
    });

    it("should handle 360-degree rotation (identity)", () => {
      const point: Point = { x: 3, y: 4 };
      const rotated = applyRotation(point, 360);

      expect(approxEqual(rotated.x, point.x, EPSILON)).toBe(true);
      expect(approxEqual(rotated.y, point.y, EPSILON)).toBe(true);
    });
  });

  describe("applyScale", () => {
    it("should scale point by factor", () => {
      const point: Point = { x: 10, y: 20 };
      const scaled = applyScale(point, 2);

      expect(scaled).toEqual({ x: 20, y: 40 });
    });

    it("should handle fractional scale", () => {
      const point: Point = { x: 100, y: 200 };
      const scaled = applyScale(point, 0.5);

      expect(scaled).toEqual({ x: 50, y: 100 });
    });

    it("should handle negative scale", () => {
      const point: Point = { x: 10, y: 20 };
      const scaled = applyScale(point, -1);

      expect(scaled).toEqual({ x: -10, y: -20 });
    });
  });

  describe("isValidViewport", () => {
    it("should return true for valid viewport", () => {
      const viewport = createViewport(612, 792, 1, 0);
      expect(isValidViewport(viewport)).toBe(true);
    });

    it("should return false for viewport with singular matrix", () => {
      const invalidViewport: ViewportTransform = {
        transform: [0, 0, 0, 0, 0, 0],
        scale: 1,
        rotation: 0,
        width: 612,
        height: 792,
      };

      expect(isValidViewport(invalidViewport)).toBe(false);
    });
  });

  describe("property tests - random points and scales", () => {
    const pageWidth = 612;
    const pageHeight = 792;
    const rotations = [0, 90, 180, 270];

    function randomPoint(maxX: number, maxY: number): Point {
      return { x: Math.random() * maxX, y: Math.random() * maxY };
    }

    function randomRect(maxX: number, maxY: number): Rect {
      const x = Math.random() * maxX * 0.5;
      const y = Math.random() * maxY * 0.5;
      return { x, y, width: Math.random() * (maxX - x), height: Math.random() * (maxY - y) };
    }

    it("should maintain roundtrip invariant for random points across all rotations", () => {
      rotations.forEach(rotation => {
        const scales = [0.5, 1, 1.5, 2, 3];

        scales.forEach(scale => {
          const viewport = createViewport(pageWidth, pageHeight, scale, rotation);

          for (let i = 0; i < 20; i++) {
            const pdfPoint = randomPoint(pageWidth, pageHeight);
            const viewportPoint = toViewportPoint(pdfPoint, viewport);
            const roundtrip = toPdfPoint(viewportPoint, viewport);

            expect(approxEqual(roundtrip.x, pdfPoint.x, EPSILON)).toBe(true);
            expect(approxEqual(roundtrip.y, pdfPoint.y, EPSILON)).toBe(true);
          }
        });
      });
    });

    it("should maintain roundtrip invariant for random rects across all rotations", () => {
      rotations.forEach(rotation => {
        const scales = [0.5, 1, 1.5, 2];

        scales.forEach(scale => {
          const viewport = createViewport(pageWidth, pageHeight, scale, rotation);

          for (let i = 0; i < 10; i++) {
            const pdfRect = randomRect(pageWidth, pageHeight);
            const viewportRect = toViewportRect(pdfRect, viewport);
            const roundtrip = toPdfRect(viewportRect, viewport);
            expect(rectsEqual(roundtrip, pdfRect, EPSILON * 20)).toBe(true);
          }
        });
      });
    });

    it("should preserve relative distances under same viewport transform", () => {
      const viewport = createViewport(pageWidth, pageHeight, 2, 90);

      for (let i = 0; i < 20; i++) {
        const p1 = randomPoint(pageWidth, pageHeight);
        const p2 = randomPoint(pageWidth, pageHeight);

        const pdfDistance = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));

        const vp1 = toViewportPoint(p1, viewport);
        const vp2 = toViewportPoint(p2, viewport);

        const viewportDistance = Math.sqrt(Math.pow(vp2.x - vp1.x, 2) + Math.pow(vp2.y - vp1.y, 2));

        const expectedViewportDistance = pdfDistance * viewport.scale;
        expect(approxEqual(viewportDistance, expectedViewportDistance, EPSILON * 100)).toBe(true);
      }
    });
  });

  describe("coordinate system correctness", () => {
    it("should handle PDF Y-axis flip (Y-up to Y-down)", () => {
      const pageHeight = 792;
      const viewport = createViewport(612, pageHeight, 1, 0);

      const pdfBottomLeft: Point = { x: 0, y: 0 };
      const viewportPoint = toViewportPoint(pdfBottomLeft, viewport);

      expect(approxEqual(viewportPoint.x, 0, EPSILON)).toBe(true);

      expect(approxEqual(viewportPoint.y, pageHeight, EPSILON)).toBe(true);
    });

    it("should handle PDF top coordinates correctly", () => {
      const pageHeight = 792;
      const viewport = createViewport(612, pageHeight, 1, 0);

      const pdfTopLeft: Point = { x: 0, y: pageHeight };
      const viewportPoint = toViewportPoint(pdfTopLeft, viewport);

      expect(approxEqual(viewportPoint.x, 0, EPSILON)).toBe(true);
      expect(approxEqual(viewportPoint.y, 0, EPSILON)).toBe(true);
    });
  });
});
