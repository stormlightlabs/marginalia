import { describe, expect, it } from "vitest";
import {
  approxEqual,
  approxZero,
  clamp,
  EPSILON,
  EPSILON_PIXEL,
  EPSILON_STRICT,
  snapArrayToIntegers,
  snapToInteger,
} from "../../src/geometry/epsilon";

describe("epsilon", () => {
  describe("constants", () => {
    it("should have sensible epsilon values", () => {
      expect(EPSILON).toBe(1e-6);
      expect(EPSILON_STRICT).toBe(1e-9);
      expect(EPSILON_PIXEL).toBe(1e-3);
      expect(EPSILON_STRICT).toBeLessThan(EPSILON);
      expect(EPSILON).toBeLessThan(EPSILON_PIXEL);
    });
  });

  describe("approxEqual", () => {
    it("should return true for identical values", () => {
      expect(approxEqual(1.0, 1.0)).toBe(true);
      expect(approxEqual(0, 0)).toBe(true);
      expect(approxEqual(-5.5, -5.5)).toBe(true);
    });

    it("should return true for values within epsilon", () => {
      expect(approxEqual(1.0, 1.0 + EPSILON * 0.5)).toBe(true);
      expect(approxEqual(1.0, 1.0 - EPSILON * 0.5)).toBe(true);
      expect(approxEqual(100, 100 + EPSILON * 0.9)).toBe(true);
    });

    it("should return false for values outside epsilon", () => {
      expect(approxEqual(1.0, 1.0 + EPSILON * 2)).toBe(false);
      expect(approxEqual(1.0, 1.0 - EPSILON * 2)).toBe(false);
      expect(approxEqual(0, 0.001)).toBe(false);
    });

    it("should work with custom epsilon", () => {
      expect(approxEqual(1.0, 1.1, 0.2)).toBe(true);
      expect(approxEqual(1.0, 1.3, 0.2)).toBe(false);
    });

    it("should handle negative values", () => {
      expect(approxEqual(-1.0, -1.0 + EPSILON * 0.5)).toBe(true);
      expect(approxEqual(-100, -100 - EPSILON * 0.5)).toBe(true);
    });
  });

  describe("approxZero", () => {
    it("should return true for zero", () => {
      expect(approxZero(0)).toBe(true);
      expect(approxZero(-0)).toBe(true);
    });

    it("should return true for values close to zero", () => {
      expect(approxZero(EPSILON * 0.5)).toBe(true);
      expect(approxZero(-EPSILON * 0.5)).toBe(true);
      expect(approxZero(1e-10)).toBe(true);
    });

    it("should return false for values far from zero", () => {
      expect(approxZero(EPSILON * 2)).toBe(false);
      expect(approxZero(-EPSILON * 2)).toBe(false);
      expect(approxZero(0.001)).toBe(false);
    });

    it("should work with custom epsilon", () => {
      expect(approxZero(0.05, 0.1)).toBe(true);
      expect(approxZero(0.15, 0.1)).toBe(false);
    });
  });

  describe("clamp", () => {
    it("should return value if within range", () => {
      expect(clamp(5, 0, 10)).toBe(5);
      expect(clamp(0, 0, 10)).toBe(0);
      expect(clamp(10, 0, 10)).toBe(10);
    });

    it("should clamp to min if below range", () => {
      expect(clamp(-5, 0, 10)).toBe(0);
      expect(clamp(-100, -50, 50)).toBe(-50);
    });

    it("should clamp to max if above range", () => {
      expect(clamp(15, 0, 10)).toBe(10);
      expect(clamp(100, -50, 50)).toBe(50);
    });

    it("should handle epsilon-aware boundary checks", () => {
      const value = 0 - EPSILON * 0.5;
      const clamped = clamp(value, 0, 10);
      expect(clamped).toBe(value);
    });

    it("should handle negative ranges", () => {
      expect(clamp(-5, -10, -1)).toBe(-5);
      expect(clamp(-15, -10, -1)).toBe(-10);
      expect(clamp(0, -10, -1)).toBe(-1);
    });
  });

  describe("snapToInteger", () => {
    it("should snap to integer when close enough", () => {
      expect(snapToInteger(5.0001, EPSILON_PIXEL)).toBe(5);
      expect(snapToInteger(4.9999, EPSILON_PIXEL)).toBe(5);
      expect(snapToInteger(10.0005, EPSILON_PIXEL)).toBe(10);
    });

    it("should not snap when too far from integer", () => {
      expect(snapToInteger(5.5)).toBe(5.5);
      expect(snapToInteger(4.2)).toBe(4.2);
      expect(snapToInteger(10.01, EPSILON_PIXEL)).toBe(10.01);
    });

    it("should handle exact integers", () => {
      expect(snapToInteger(5)).toBe(5);
      expect(snapToInteger(0)).toBe(0);
      expect(snapToInteger(-3)).toBe(-3);
    });

    it("should work with negative values", () => {
      expect(snapToInteger(-5.0001, EPSILON_PIXEL)).toBe(-5);
      expect(snapToInteger(-4.9999, EPSILON_PIXEL)).toBe(-5);
    });

    it("should work with custom epsilon", () => {
      expect(snapToInteger(5.01, 0.02)).toBe(5);
      expect(snapToInteger(5.05, 0.02)).toBe(5.05);
    });
  });

  describe("snapArrayToIntegers", () => {
    it("should snap all close values in array", () => {
      const input = [1.0001, 2.9999, 3.5, 4.0, 5.0002];
      const expected = [1, 3, 3.5, 4, 5];
      expect(snapArrayToIntegers(input, EPSILON_PIXEL)).toEqual(expected);
    });

    it("should handle empty array", () => {
      expect(snapArrayToIntegers([])).toEqual([]);
    });

    it("should handle array with exact integers", () => {
      const input = [1, 2, 3, 4, 5];
      expect(snapArrayToIntegers(input)).toEqual(input);
    });

    it("should handle negative values", () => {
      const input = [-1.0001, -2.9999, -3.5];
      const expected = [-1, -3, -3.5];
      expect(snapArrayToIntegers(input, EPSILON_PIXEL)).toEqual(expected);
    });
  });

  describe("precision edge cases", () => {
    it("should handle floating-point arithmetic errors", () => {
      const sum = 0.1 + 0.2;
      expect(sum === 0.3).toBe(false);
      expect(approxEqual(sum, 0.3)).toBe(true);
    });

    it("should handle very small numbers", () => {
      expect(approxEqual(1e-10, 0)).toBe(true);
      expect(approxEqual(1e-10, 0, EPSILON_STRICT)).toBe(false);
    });

    it("should handle very large numbers", () => {
      expect(approxEqual(1e10, 1e10 + 1e-5)).toBe(true);
      expect(approxEqual(1e10, 1e10 + 1)).toBe(false);
    });
  });
});
