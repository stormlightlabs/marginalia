/**
 * PDF.js annotation layer rendering for links and interactive forms
 *
 * Milestone C: PDF Engine - PDF.js Rendering + Coordinate Correctness
 */

import type { PDFPageProxy } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";

/**
 * Annotation data from PDF.js
 */
export interface AnnotationData {
  id: string;
  annotationType: number;
  rect: [number, number, number, number];
  url?: string;
  dest?: any;
  subtype?: string;
  [key: string]: any;
}

/**
 * Gets annotations from a PDF page
 *
 * @param page - PDF.js page proxy
 * @returns Promise resolving to array of annotations
 */
export async function getAnnotations(page: PDFPageProxy): Promise<AnnotationData[]> {
  const annotations = await page.getAnnotations();
  return annotations as AnnotationData[];
}

/**
 * Renders annotation layer into a container element
 *
 * This creates clickable link overlays and interactive form elements
 * that match the PDF's native annotations.
 *
 * @param container - DOM element to render into
 * @param page - PDF.js page proxy
 * @param viewport - Page viewport for coordinate transformations
 * @param options - Rendering options
 * @returns Cleanup function to remove event listeners
 *
 * @example
 * ```ts
 * const cleanup = await renderAnnotationLayer(element, page, viewport, {
 *   onLinkClick: (url) => window.open(url, '_blank')
 * });
 * ```
 */
export async function renderAnnotationLayer(
  container: HTMLElement,
  page: PDFPageProxy,
  viewport: PageViewport,
  options?: { onLinkClick?: (url: string) => void; onDestinationClick?: (dest: any) => void },
): Promise<() => void> {
  container.innerHTML = "";

  const annotations = await getAnnotations(page);
  const linkService = createLinkService(options);

  const annotationFrag = document.createDocumentFragment();

  for (const annotation of annotations) {
    const element = createAnnotationElement(annotation, viewport, linkService);
    if (element) {
      annotationFrag.appendChild(element);
    }
  }

  container.appendChild(annotationFrag);

  return () => {
    container.innerHTML = "";
  };
}

/**
 * Creates a link service for handling annotation clicks
 */
function createLinkService(
  options?: { onLinkClick?: (url: string) => void; onDestinationClick?: (dest: any) => void },
) {
  return {
    navigateToUrl: (url: string) => {
      if (options?.onLinkClick) {
        options.onLinkClick(url);
      } else {
        window.open(url, "_blank");
      }
    },
    navigateToDestination: (dest: any) => {
      if (options?.onDestinationClick) {
        options.onDestinationClick(dest);
      }
    },
  };
}

/**
 * Creates a DOM element for a single annotation
 */
function createAnnotationElement(
  annotation: AnnotationData,
  viewport: PageViewport,
  linkService: ReturnType<typeof createLinkService>,
): HTMLElement | null {
  if (annotation.annotationType !== 2) {
    return null;
  }

  const element = document.createElement("a");
  element.className = "pdf-annotation-link";

  const rect = viewport.convertToViewportRectangle(annotation.rect);
  const [x1, y1, x2, y2] = rect;

  element.style.position = "absolute";
  element.style.left = `${Math.min(x1, x2)}px`;
  element.style.top = `${Math.min(y1, y2)}px`;
  element.style.width = `${Math.abs(x2 - x1)}px`;
  element.style.height = `${Math.abs(y2 - y1)}px`;

  element.style.cursor = "pointer";
  element.style.border = "1px solid transparent";
  element.style.backgroundColor = "transparent";

  element.style.setProperty("--hover-border", "1px solid rgba(0, 123, 255, 0.3)");

  if (annotation.url) {
    element.href = annotation.url;
    element.target = "_blank";
    element.rel = "noopener noreferrer";
    element.onclick = (e) => {
      e.preventDefault();
      linkService.navigateToUrl(annotation.url!);
    };
  } else if (annotation.dest) {
    element.href = "#";
    element.onclick = (e) => {
      e.preventDefault();
      linkService.navigateToDestination(annotation.dest);
    };
  }

  return element;
}

/**
 * Annotation layer CSS that should be injected into the page
 * This can be added to your global CSS or injected programmatically
 */
export const annotationLayerCSS = `
.pdf-annotation-link:hover {
  border: var(--hover-border, 1px solid rgba(0, 123, 255, 0.3));
  background-color: rgba(0, 123, 255, 0.05);
}
`;
