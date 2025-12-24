import { describe, expect, it } from "vitest";
import { EPSILON } from "../../src/geometry/epsilon";
import {
  expandRect,
  getRectArea,
  getRectCenter,
  getRectCorners,
  normalizeRect,
  type Point,
  type Rect,
  rectContainsPoint,
  rectFromPoints,
  rectIntersection,
  rectsEqual,
  rectsIntersect,
  rectUnion,
  scaleRect,
} from "../../src/geometry/rect";

describe("rect", () => {
  describe("normalizeRect", () => {
    it("should keep positive dimensions unchanged", () => {
      const rect: Rect = { x: 10, y: 20, width: 100, height: 50 };
      const normalized = normalizeRect(rect);
      expect(normalized).toEqual(rect);
    });

    it("should normalize negative width", () => {
      const rect: Rect = { x: 100, y: 20, width: -50, height: 30 };
      const normalized = normalizeRect(rect);
      expect(normalized).toEqual({ x: 50, y: 20, width: 50, height: 30 });
    });

    it("should normalize negative height", () => {
      const rect: Rect = { x: 10, y: 100, width: 50, height: -60 };
      const normalized = normalizeRect(rect);
      expect(normalized).toEqual({ x: 10, y: 40, width: 50, height: 60 });
    });

    it("should normalize both negative dimensions", () => {
      const rect: Rect = { x: 100, y: 100, width: -50, height: -60 };
      const normalized = normalizeRect(rect);
      expect(normalized).toEqual({ x: 50, y: 40, width: 50, height: 60 });
    });

    it("should handle zero dimensions", () => {
      const rect: Rect = { x: 10, y: 20, width: 0, height: 0 };
      const normalized = normalizeRect(rect);
      expect(normalized).toEqual(rect);
    });

    describe("invariants", () => {
      it("should ensure width >= 0", () => {
        const testCases: Rect[] = [
          { x: 0, y: 0, width: -10, height: 10 },
          { x: 100, y: 50, width: -200, height: 100 },
          { x: 50, y: 50, width: -1, height: 1 },
        ];

        testCases.forEach(rect => {
          const normalized = normalizeRect(rect);
          expect(normalized.width).toBeGreaterThanOrEqual(0);
        });
      });

      it("should ensure height >= 0", () => {
        const testCases: Rect[] = [
          { x: 0, y: 0, width: 10, height: -10 },
          { x: 100, y: 200, width: 100, height: -300 },
          { x: 50, y: 50, width: 1, height: -1 },
        ];

        testCases.forEach(rect => {
          const normalized = normalizeRect(rect);
          expect(normalized.height).toBeGreaterThanOrEqual(0);
        });
      });

      it("should preserve area (absolute value)", () => {
        const testCases: Rect[] = [{ x: 0, y: 0, width: -10, height: 10 }, { x: 0, y: 0, width: 10, height: -10 }, {
          x: 0,
          y: 0,
          width: -10,
          height: -10,
        }, { x: 50, y: 50, width: -20, height: -30 }];

        testCases.forEach(rect => {
          const area = Math.abs(rect.width * rect.height);
          const normalized = normalizeRect(rect);
          expect(normalized.width * normalized.height).toBe(area);
        });
      });

      it("should be idempotent", () => {
        const testCases: Rect[] = [
          { x: 0, y: 0, width: -10, height: 10 },
          { x: 100, y: 100, width: -50, height: -60 },
          { x: 50, y: 50, width: 20, height: 30 },
        ];

        testCases.forEach(rect => {
          const normalized1 = normalizeRect(rect);
          const normalized2 = normalizeRect(normalized1);
          expect(normalized2).toEqual(normalized1);
        });
      });
    });
  });

  describe("rectFromPoints", () => {
    it("should create rect from two corner points", () => {
      const p1: Point = { x: 10, y: 20 };
      const p2: Point = { x: 110, y: 70 };
      const rect = rectFromPoints(p1, p2);
      expect(rect).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    });

    it("should handle reversed points (automatic normalization)", () => {
      const p1: Point = { x: 110, y: 70 };
      const p2: Point = { x: 10, y: 20 };
      const rect = rectFromPoints(p1, p2);
      expect(rect).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    });

    it("should handle negative coordinates", () => {
      const p1: Point = { x: -10, y: -20 };
      const p2: Point = { x: 10, y: 20 };
      const rect = rectFromPoints(p1, p2);
      expect(rect).toEqual({ x: -10, y: -20, width: 20, height: 40 });
    });
  });

  describe("getRectCorners", () => {
    it("should return four corners in correct order", () => {
      const rect: Rect = { x: 10, y: 20, width: 100, height: 50 };
      const corners = getRectCorners(rect);

      expect(corners[0]).toEqual({ x: 10, y: 20 });
      expect(corners[1]).toEqual({ x: 110, y: 20 });
      expect(corners[2]).toEqual({ x: 110, y: 70 });
      expect(corners[3]).toEqual({ x: 10, y: 70 });
    });

    it("should work with zero-sized rect", () => {
      const rect: Rect = { x: 50, y: 50, width: 0, height: 0 };
      const corners = getRectCorners(rect);

      corners.forEach(corner => {
        expect(corner).toEqual({ x: 50, y: 50 });
      });
    });
  });

  describe("getRectCenter", () => {
    it("should return center point", () => {
      const rect: Rect = { x: 0, y: 0, width: 100, height: 50 };
      const center = getRectCenter(rect);
      expect(center).toEqual({ x: 50, y: 25 });
    });

    it("should work with offset rectangles", () => {
      const rect: Rect = { x: 100, y: 200, width: 60, height: 40 };
      const center = getRectCenter(rect);
      expect(center).toEqual({ x: 130, y: 220 });
    });

    it("should work with negative coordinates", () => {
      const rect: Rect = { x: -100, y: -100, width: 200, height: 100 };
      const center = getRectCenter(rect);
      expect(center).toEqual({ x: 0, y: -50 });
    });
  });

  describe("rectContainsPoint", () => {
    const rect: Rect = { x: 10, y: 20, width: 100, height: 50 };

    it("should return true for points inside", () => {
      expect(rectContainsPoint(rect, { x: 50, y: 40 })).toBe(true);
      expect(rectContainsPoint(rect, { x: 15, y: 25 })).toBe(true);
    });

    it("should return true for points on boundaries", () => {
      expect(rectContainsPoint(rect, { x: 10, y: 20 })).toBe(true);
      expect(rectContainsPoint(rect, { x: 110, y: 70 })).toBe(true);
      expect(rectContainsPoint(rect, { x: 10, y: 40 })).toBe(true);
      expect(rectContainsPoint(rect, { x: 60, y: 20 })).toBe(true);
    });

    it("should return false for points outside", () => {
      expect(rectContainsPoint(rect, { x: 5, y: 40 })).toBe(false);
      expect(rectContainsPoint(rect, { x: 115, y: 40 })).toBe(false);
      expect(rectContainsPoint(rect, { x: 50, y: 15 })).toBe(false);
      expect(rectContainsPoint(rect, { x: 50, y: 75 })).toBe(false);
    });
  });

  describe("rectsIntersect", () => {
    it("should return true for overlapping rects", () => {
      const r1: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const r2: Rect = { x: 50, y: 50, width: 100, height: 100 };
      expect(rectsIntersect(r1, r2)).toBe(true);
    });

    it("should return true for touching rects", () => {
      const r1: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const r2: Rect = { x: 100, y: 0, width: 100, height: 100 };
      expect(rectsIntersect(r1, r2)).toBe(true);
    });

    it("should return false for non-overlapping rects", () => {
      const r1: Rect = { x: 0, y: 0, width: 50, height: 50 };
      const r2: Rect = { x: 100, y: 100, width: 50, height: 50 };
      expect(rectsIntersect(r1, r2)).toBe(false);
    });

    it("should return true when one rect contains another", () => {
      const r1: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const r2: Rect = { x: 25, y: 25, width: 50, height: 50 };
      expect(rectsIntersect(r1, r2)).toBe(true);
    });
  });

  describe("rectIntersection", () => {
    it("should return intersection of overlapping rects", () => {
      const r1: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const r2: Rect = { x: 50, y: 50, width: 100, height: 100 };
      const intersection = rectIntersection(r1, r2);
      expect(intersection).toEqual({ x: 50, y: 50, width: 50, height: 50 });
    });

    it("should return null for non-overlapping rects", () => {
      const r1: Rect = { x: 0, y: 0, width: 50, height: 50 };
      const r2: Rect = { x: 100, y: 100, width: 50, height: 50 };
      const intersection = rectIntersection(r1, r2);
      expect(intersection).toBeNull();
    });

    it("should return smaller rect when one contains another", () => {
      const r1: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const r2: Rect = { x: 25, y: 25, width: 50, height: 50 };
      const intersection = rectIntersection(r1, r2);
      expect(intersection).toEqual(r2);
    });
  });

  describe("rectUnion", () => {
    it("should return bounding box of two rects", () => {
      const r1: Rect = { x: 0, y: 0, width: 50, height: 50 };
      const r2: Rect = { x: 100, y: 100, width: 50, height: 50 };
      const union = rectUnion(r1, r2);
      expect(union).toEqual({ x: 0, y: 0, width: 150, height: 150 });
    });

    it("should return larger rect when one contains another", () => {
      const r1: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const r2: Rect = { x: 25, y: 25, width: 50, height: 50 };
      const union = rectUnion(r1, r2);
      expect(union).toEqual(r1);
    });

    it("should work with overlapping rects", () => {
      const r1: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const r2: Rect = { x: 50, y: 50, width: 100, height: 100 };
      const union = rectUnion(r1, r2);
      expect(union).toEqual({ x: 0, y: 0, width: 150, height: 150 });
    });
  });

  describe("scaleRect", () => {
    it("should scale rect while keeping center fixed", () => {
      const rect: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const scaled = scaleRect(rect, 2);

      expect(scaled.width).toBe(200);
      expect(scaled.height).toBe(200);

      const originalCenter = getRectCenter(rect);
      const scaledCenter = getRectCenter(scaled);
      expect(scaledCenter).toEqual(originalCenter);
    });

    it("should shrink rect with scale < 1", () => {
      const rect: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const scaled = scaleRect(rect, 0.5);

      expect(scaled.width).toBe(50);
      expect(scaled.height).toBe(50);
      expect(scaled.x).toBe(25);
      expect(scaled.y).toBe(25);
    });
  });

  describe("expandRect", () => {
    it("should expand rect by margin", () => {
      const rect: Rect = { x: 10, y: 10, width: 80, height: 80 };
      const expanded = expandRect(rect, 10);
      expect(expanded).toEqual({ x: 0, y: 0, width: 100, height: 100 });
    });

    it("should contract rect with negative margin", () => {
      const rect: Rect = { x: 0, y: 0, width: 100, height: 100 };
      const contracted = expandRect(rect, -10);
      expect(contracted).toEqual({ x: 10, y: 10, width: 80, height: 80 });
    });
  });

  describe("rectsEqual", () => {
    it("should return true for identical rects", () => {
      const r1: Rect = { x: 10, y: 20, width: 100, height: 50 };
      const r2: Rect = { x: 10, y: 20, width: 100, height: 50 };
      expect(rectsEqual(r1, r2)).toBe(true);
    });

    it("should return true for approximately equal rects", () => {
      const r1: Rect = { x: 10, y: 20, width: 100, height: 50 };
      const r2: Rect = { x: 10 + EPSILON * 0.5, y: 20 - EPSILON * 0.5, width: 100, height: 50 };
      expect(rectsEqual(r1, r2)).toBe(true);
    });

    it("should return false for different rects", () => {
      const r1: Rect = { x: 10, y: 20, width: 100, height: 50 };
      const r2: Rect = { x: 11, y: 20, width: 100, height: 50 };
      expect(rectsEqual(r1, r2)).toBe(false);
    });
  });

  describe("getRectArea", () => {
    it("should calculate area correctly", () => {
      const rect: Rect = { x: 0, y: 0, width: 100, height: 50 };
      expect(getRectArea(rect)).toBe(5000);
    });

    it("should handle zero-area rects", () => {
      expect(getRectArea({ x: 0, y: 0, width: 0, height: 100 })).toBe(0);
      expect(getRectArea({ x: 0, y: 0, width: 100, height: 0 })).toBe(0);
    });

    it("should normalize before calculating (handle negative dimensions)", () => {
      const rect: Rect = { x: 0, y: 0, width: -100, height: -50 };
      expect(getRectArea(rect)).toBe(5000);
    });
  });

  describe("property tests - random rectangles", () => {
    function randomRect(): Rect {
      return {
        x: Math.random() * 1000 - 500,
        y: Math.random() * 1000 - 500,
        width: Math.random() * 200 - 100,
        height: Math.random() * 200 - 100,
      };
    }

    it("should maintain normalization invariants for random rects", () => {
      for (let i = 0; i < 100; i++) {
        const rect = randomRect();
        const normalized = normalizeRect(rect);

        expect(normalized.width).toBeGreaterThanOrEqual(0);
        expect(normalized.height).toBeGreaterThanOrEqual(0);
        expect(normalizeRect(normalized)).toEqual(normalized);

        const expectedArea = Math.abs(rect.width * rect.height);
        expect(Math.abs(getRectArea(normalized) - expectedArea)).toBeLessThan(EPSILON);
      }
    });
  });
});
