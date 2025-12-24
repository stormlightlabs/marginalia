/**
 * PDF.js text layer rendering for text selection and search
 *
 * Uses PDF.js's built-in TextLayer class for proper text rendering
 */

import type { PDFPageProxy } from "pdfjs-dist";
import { TextLayer } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";

/**
 * Renders text layer into a container element using PDF.js TextLayer
 *
 * This creates a selectable, searchable text layer that overlays the canvas.
 * Uses PDF.js's built-in TextLayer class which handles coordinate transformations
 * and text positioning correctly.
 *
 * @param container - DOM element to render into
 * @param page - PDF.js page proxy
 * @param viewport - Page viewport for coordinate transformations
 * @returns Cleanup function to cancel any pending operations
 */
export async function renderTextLayer(
  container: HTMLElement,
  page: PDFPageProxy,
  viewport: PageViewport,
): Promise<() => void> {
  container.innerHTML = "";
  container.style.setProperty("--scale-factor", viewport.scale.toString());

  const textContent = await page.getTextContent();
  const textLayer = new TextLayer({ textContentSource: textContent, container, viewport });

  await textLayer.render();

  return () => {
    textLayer.cancel();
    container.innerHTML = "";
  };
}

/**
 * Highlights text spans in the text layer (for search results)
 *
 * @param container - Text layer container element
 * @param matches - Array of match indices and lengths
 */
export function highlightTextMatches(container: HTMLElement, matches: Array<{ index: number; length: number }>): void {
  const divs = container.querySelectorAll("div");

  divs.forEach((div) => div.classList.remove("highlight"));

  matches.forEach((match) => {
    if (match.index >= 0 && match.index < divs.length) {
      divs[match.index].classList.add("highlight");
    }
  });
}
