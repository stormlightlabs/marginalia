/**
 * PDF.js annotation layer rendering for links and interactive forms
 *
 * Uses PDF.js's built-in AnnotationLayer class for proper annotation rendering
 */

import type { PDFPageProxy } from "pdfjs-dist";
import { AnnotationLayer } from "pdfjs-dist";
import type { IPDFLinkService } from "pdfjs-dist/types/src/display/annotation_layer";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";

type LinkServiceOptions = { onLinkClick?: (url: string) => void; onDestinationClick?: (dest: any) => void };

class SimpleLinkService implements IPDFLinkService {
  private _page = 1;
  private _rotation = 0;
  pagesCount = 0;
  externalLinkEnabled = true;
  isInPresentationMode = false;

  constructor(private readonly options?: LinkServiceOptions) {}

  get page(): number {
    return this._page;
  }

  set page(value: number) {
    this._page = value;
  }

  get rotation(): number {
    return this._rotation;
  }

  set rotation(value: number) {
    this._rotation = value;
  }

  setDocument(): void {}
  setViewer(): void {}
  setHistory(): void {}

  goToDestination(dest: string | any[]): Promise<void> {
    if (this.options?.onDestinationClick) {
      this.options.onDestinationClick(dest);
    }
    return Promise.resolve();
  }

  goToPage(val: number | string): void {
    if (typeof val === "number") {
      this._page = val;
    }
  }

  goToXY(pageNumber: number, _x?: number, _y?: number): void {
    this._page = pageNumber;
  }

  addLinkAttributes(link: HTMLAnchorElement, url: string, newWindow: boolean = false): void {
    if (newWindow) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    link.setAttribute("href", url);

    const handler = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();

      if (this.options?.onLinkClick) {
        this.options.onLinkClick(url);
        return;
      }

      if (newWindow) {
        window.open(url, "_blank", "noopener,noreferrer");
      } else {
        window.open(url, "_self");
      }
    };

    link.addEventListener("click", handler, { capture: true });
  }

  getDestinationHash(_dest: any): string {
    return "#";
  }

  getAnchorUrl(hash: string): string {
    return hash;
  }

  setHash(_hash: string): void {}
  executeNamedAction(_action: string): void {}
  executeSetOCGState(_action: Object): void {}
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
  options?: LinkServiceOptions,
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
