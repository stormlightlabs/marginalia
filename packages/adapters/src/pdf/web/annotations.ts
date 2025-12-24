/**
 * PDF.js annotation layer rendering for links and interactive forms
 *
 * Uses PDF.js's built-in AnnotationLayer class for proper annotation rendering
 */

import type { PDFPageProxy } from "pdfjs-dist";
import { AnnotationLayer } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";

/**
 * Simple link service implementation for handling annotation navigation
 */
class SimpleLinkService {
  constructor(private options?: { onLinkClick?: (url: string) => void; onDestinationClick?: (dest: any) => void }) {}

  externalLinkTarget = 2;
  externalLinkRel = "noopener noreferrer";
  externalLinkEnabled = true;
  isInPresentationMode = false;

  getDestinationHash(dest: any): string {
    return "#";
  }

  getAnchorUrl(hash: string): string {
    return hash;
  }

  navigateTo(dest: any): void {
    if (this.options?.onDestinationClick) {
      this.options.onDestinationClick(dest);
    }
  }

  goToDestination(dest: any): void {
    this.navigateTo(dest);
  }

  addLinkAttributes(link: HTMLAnchorElement, url: string, newWindow: boolean = false): void {
    if (newWindow) {
      link.target = "_blank";
      link.rel = this.externalLinkRel;
    }

    if (url.startsWith("http://") || url.startsWith("https://")) {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        if (this.options?.onLinkClick) {
          this.options.onLinkClick(url);
        } else {
          window.open(url, "_blank", "noopener,noreferrer");
        }
      });
    }
  }

  getPageIndex(pageNum: number): number {
    return pageNum - 1;
  }

  setDocument(): void {}
  setViewer(): void {}
  setHistory(): void {}
}

/**
 * Renders annotation layer into a container element using PDF.js AnnotationLayer
 *
 * This creates clickable link overlays and interactive form elements
 * that match the PDF's native annotations.
 *
 * @param container - DOM element to render into
 * @param page - PDF.js page proxy
 * @param viewport - Page viewport for coordinate transformations
 * @param options - Rendering options
 * @returns Cleanup function to remove event listeners
 */
export async function renderAnnotationLayer(
  container: HTMLElement,
  page: PDFPageProxy,
  viewport: PageViewport,
  options?: { onLinkClick?: (url: string) => void; onDestinationClick?: (dest: any) => void },
): Promise<() => void> {
  container.innerHTML = "";

  const annotations = await page.getAnnotations({ intent: "display" });
  const linkService = new SimpleLinkService(options);

  const annotationLayer = new AnnotationLayer({
    div: container,
    accessibilityManager: null,
    annotationCanvasMap: null,
    annotationEditorUIManager: null,
    page,
    viewport,
    structTreeLayer: null,
    commentManager: null,
    linkService,
    annotationStorage: null,
  });

  await annotationLayer.render({
    viewport,
    div: container as HTMLDivElement,
    annotations,
    page,
    linkService,
    renderForms: false,
    imageResourcesPath: "",
  });

  return () => {
    container.innerHTML = "";
  };
}
