import type { PDFPageProxy, RenderTask } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";

/**
 * Render options for PDF page rendering
 */
export interface RenderOptions {
  /** Canvas element or 2D context to render into */
  canvas: HTMLCanvasElement;
  /** Page viewport for transformations */
  viewport: PageViewport;
  /** Optional background color (default: white) */
  background?: string;
  /** Enable text rendering (default: false, use TextLayer instead) */
  renderText?: boolean;
  /** Enable annotation rendering (default: false, use AnnotationLayer instead) */
  renderAnnotations?: boolean;
}

/**
 * Renders a PDF page to a canvas element
 *
 * @param page - PDF.js page proxy
 * @param options - Render options
 * @returns Render task that can be cancelled
 *
 * @example
 * ```ts
 * const viewport = page.getViewport({ scale: 1.5 });
 * const renderTask = renderPageToCanvas(page, { canvas, viewport });
 *
 * // Later, if needed:
 * await renderTask.promise;
 * ```
 */
export function renderPageToCanvas(page: PDFPageProxy, options: RenderOptions): RenderTask {
  const { canvas, viewport, background = "white" } = options;

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) {
    throw new Error("Failed to get 2D context from canvas");
  }

  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const renderTask = page.render({ canvasContext: ctx, viewport, canvas });

  return renderTask;
}

/**
 * Renders a PDF page to an offscreen canvas (for thumbnails or export)
 *
 * @param page - PDF.js page proxy
 * @param scale - Scale factor for rendering (default: 1.0)
 * @returns Promise resolving to the rendered canvas
 *
 * @example
 * ```ts
 * const thumbnailCanvas = await renderPageToImage(page, 0.2);
 * document.body.appendChild(thumbnailCanvas);
 * ```
 */
export async function renderPageToImage(page: PDFPageProxy, scale = 1.0): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");

  const renderTask = renderPageToCanvas(page, { canvas, viewport });
  await renderTask.promise;

  return canvas;
}

/**
 * Exports a PDF page as a data URL (PNG/JPEG)
 *
 * @param page - PDF.js page proxy
 * @param scale - Scale factor for rendering
 * @param format - Image format (default: 'image/png')
 * @param quality - JPEG quality 0-1 (only for JPEG)
 * @returns Promise resolving to data URL
 *
 * @example
 * ```ts
 * const dataUrl = await exportPageAsImage(page, 2.0, 'image/jpeg', 0.9);
 * const img = new Image();
 * img.src = dataUrl;
 * ```
 */
export async function exportPageAsImage(
  page: PDFPageProxy,
  scale = 1.0,
  format: "image/png" | "image/jpeg" = "image/png",
  quality = 0.92,
): Promise<string> {
  const canvas = await renderPageToImage(page, scale);
  return canvas.toDataURL(format, quality);
}

/**
 * Gets the optimal canvas size for a given container and page
 *
 * @param page - PDF.js page proxy
 * @param containerWidth - Available width in pixels
 * @param containerHeight - Available height in pixels (optional)
 * @returns Optimal scale and dimensions
 */
export function getOptimalCanvasSize(
  page: PDFPageProxy,
  containerWidth: number,
  containerHeight?: number,
): { scale: number; width: number; height: number } {
  const baseViewport = page.getViewport({ scale: 1.0 });

  let scale = containerWidth / baseViewport.width;

  if (containerHeight) {
    const scaleForHeight = containerHeight / baseViewport.height;
    scale = Math.min(scale, scaleForHeight);
  }

  const viewport = page.getViewport({ scale });

  return { scale, width: viewport.width, height: viewport.height };
}

/**
 * Common scale presets for PDF viewing
 */
export const SCALE_PRESETS = {
  /** Fit page width to container */
  FIT_WIDTH: "fit-width" as const,
  /** Fit entire page in container */
  FIT_PAGE: "fit-page" as const,
  /** Actual size (100%) */
  ACTUAL_SIZE: 1.0,
  /** Common zoom levels */
  ZOOM_50: 0.5,
  ZOOM_75: 0.75,
  ZOOM_100: 1.0,
  ZOOM_125: 1.25,
  ZOOM_150: 1.5,
  ZOOM_200: 2.0,
  ZOOM_300: 3.0,
  ZOOM_400: 4.0,
} as const;

/**
 * Calculates scale based on preset
 *
 * @param preset - Scale preset or numeric value
 * @param page - PDF.js page proxy
 * @param containerWidth - Available width
 * @param containerHeight - Available height
 * @returns Calculated scale factor
 */
export function calculateScale(
  preset: typeof SCALE_PRESETS[keyof typeof SCALE_PRESETS] | number,
  page: PDFPageProxy,
  containerWidth: number,
  containerHeight?: number,
): number {
  if (typeof preset === "number") {
    return preset;
  }

  if (preset === "fit-width") {
    const baseViewport = page.getViewport({ scale: 1.0 });
    return containerWidth / baseViewport.width;
  }

  if (preset === "fit-page") {
    const { scale } = getOptimalCanvasSize(page, containerWidth, containerHeight);
    return scale;
  }

  return 1.0;
}
