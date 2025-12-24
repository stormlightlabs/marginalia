/**
 * PDF.js text layer rendering for text selection and search
 */

import type { PDFPageProxy } from "pdfjs-dist";
import type { TextItem } from "pdfjs-dist/types/src/display/api";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";

/**
 * Text content with positioning information
 */
export type TextContent = { items: TextItem[]; styles: Record<string, any> };

/**
 * Gets text content from a PDF page
 *
 * @param page - PDF.js page proxy
 * @returns Promise resolving to text content with positioning
 */
export async function getTextContent(page: PDFPageProxy): Promise<TextContent> {
  const content = await page.getTextContent();
  return content as TextContent;
}

/**
 * Renders text layer into a container element
 *
 * This creates a selectable, searchable text layer that overlays the canvas.
 * The text layer uses PDF.js's built-in text rendering which handles
 * coordinate transformations and text positioning.
 *
 * @param container - DOM element to render into
 * @param page - PDF.js page proxy
 * @param viewport - Page viewport for coordinate transformations
 * @returns Cleanup function to cancel any pending operations
 *
 * @example
 * ```ts
 * const cleanup = await renderTextLayer(element, page, viewport);
 * // Later, when unmounting:
 * cleanup();
 * ```
 */
export async function renderTextLayer(
  container: HTMLElement,
  page: PDFPageProxy,
  viewport: PageViewport,
): Promise<() => void> {
  container.innerHTML = "";
  container.style.setProperty("--scale-factor", viewport.scale.toString());

  const textContent = await getTextContent(page);

  const textLayerFrag = document.createDocumentFragment();

  for (const item of textContent.items) {
    if (!("str" in item)) continue;

    const textItem = item as TextItem;
    if (!textItem.str) continue;

    const div = document.createElement("div");
    div.textContent = textItem.str;

    const tx = textItem.transform;
    if (tx) {
      const angle = Math.atan2(tx[1], tx[0]);
      const style = div.style;

      if (angle !== 0) {
        style.transform = `matrix(${tx[0]},${tx[1]},${tx[2]},${tx[3]},${tx[4]},${tx[5]})`;
      } else {
        style.left = `${tx[4]}px`;
        style.top = `${tx[5]}px`;
      }

      style.fontSize = `${Math.hypot(tx[2], tx[3])}px`;
      style.fontFamily = textContent.styles[textItem.fontName as string]?.fontFamily || "sans-serif";
    }

    if (textItem.width) {
      div.style.width = `${textItem.width}px`;
    }

    textLayerFrag.appendChild(div);
  }

  container.appendChild(textLayerFrag);

  return () => {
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
