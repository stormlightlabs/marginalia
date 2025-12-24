/**
 * Epsilon utilities for floating-point comparisons in geometric calculations.
 *
 * Floating-point arithmetic is inherently imprecise. When dealing with PDF coordinates,
 * viewport transforms, and geometric operations, we need tolerances to handle rounding errors.
 */

/**
 * Default epsilon for floating-point comparisons.
 * This is suitable for most PDF coordinate comparisons where sub-pixel precision isn't critical.
 */
export const EPSILON = 1e-6;

/**
 * Stricter epsilon for high-precision calculations.
 */
export const EPSILON_STRICT = 1e-9;

/**
 * Relaxed epsilon for viewport pixel comparisons.
 * Since pixels are discrete, we can tolerate slightly larger errors.
 */
export const EPSILON_PIXEL = 1e-3;

/**
 * Check if two numbers are approximately equal within a tolerance.
 *
 * We combine an absolute tolerance (good for values near zero) with a capped
 * relative tolerance so that very large magnitudes do not accidentally produce
 * huge windows of equivalence.
 */
export function approxEqual(a: number, b: number, epsilon = EPSILON): boolean {
  const diff = Math.abs(a - b);
  if (diff === 0) return true;

  const maxAbs = Math.max(Math.abs(a), Math.abs(b));
  const useAbsoluteFallback = epsilon >= EPSILON;

  const absoluteTolerance = useAbsoluteFallback ? epsilon : epsilon * maxAbs;
  if (absoluteTolerance > 0 && diff < absoluteTolerance) {
    return true;
  }

  if (maxAbs === 0) return false;

  const relativeThreshold = 1 / EPSILON;
  if (maxAbs <= relativeThreshold) return false;

  const cappedScale = Math.min(maxAbs, 1 / epsilon);
  const relativeTolerance = epsilon * cappedScale;

  return relativeTolerance > 0 && diff < relativeTolerance;
}

/**
 * Check if a number is approximately zero.
 */
export function approxZero(value: number, epsilon = EPSILON): boolean {
  return Math.abs(value) < epsilon;
}

/**
 * Clamp a value to a range, with epsilon-aware boundary checks.
 */
export function clamp(value: number, min: number, max: number, epsilon = EPSILON): number {
  if (value < min - epsilon) return min;
  if (value > max + epsilon) return max;
  return value;
}

/**
 * Snap a value to the nearest integer if it's within epsilon of that integer.
 * Useful for cleaning up coordinates that should be exact integers after transforms.
 */
export function snapToInteger(value: number, epsilon = EPSILON_PIXEL): number {
  const rounded = Math.round(value);
  return approxEqual(value, rounded, epsilon) ? rounded : value;
}

/**
 * Snap all values in an array to integers if they're close enough.
 */
export function snapArrayToIntegers(values: number[], epsilon = EPSILON_PIXEL): number[] {
  return values.map(v => snapToInteger(v, epsilon));
}
