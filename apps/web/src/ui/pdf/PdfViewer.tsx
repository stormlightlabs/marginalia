import type { PDFDocumentProxy } from "pdfjs-dist";
import { createViewport, DEFAULT_PAGE_DIMENSION, type PageDimensions } from "pdfstorm-core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PageThumbnails } from "../controls/PageThumbnails";
import { PdfStatusBar } from "../controls/PdfStatusBar";
import { PdfToolbar } from "../controls/PdfToolbar";
import type { ZoomCommand } from "../controls/ZoomControls";
import { ErrorBoundary } from "../ErrorBoundary";
import { PdfPageList } from "./PdfPageList";

type PdfViewerProps = {
  doc: PDFDocumentProxy;
  docId: string;
  documentTitle?: string;
  initialPage?: number;
  initialScale?: number;
  initialRotation?: number;
  onBackToLibrary?: () => void;
};

const PAGE_GAP = 16;
const PAGE_PADDING_X = 24;

export function PdfViewer(
  { doc, docId, documentTitle, initialPage = 1, initialScale = 1.0, initialRotation = 0, onBackToLibrary }:
    PdfViewerProps,
) {
  const clampedInitialPage = useMemo(() => Math.max(1, Math.min(initialPage, doc.numPages)), [
    initialPage,
    doc.numPages,
  ]);

  const [currentPage, setCurrentPage] = useState(clampedInitialPage);
  const [scale, setScale] = useState(initialScale);
  const [rotation, setRotation] = useState(initialRotation);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [pageDimensions, setPageDimensions] = useState<PageDimensions[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const getScrollElement = useCallback(() => scrollContainerRef.current, [scrollContainerRef]);

  useEffect(() => {
    const element = scrollContainerRef.current;
    if (!element) return;

    const updateSize = () => {
      setViewportSize({ width: element.clientWidth, height: element.clientHeight });
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const resizeObserver = new ResizeObserver(updateSize);
      resizeObserver.observe(element);

      return () => {
        resizeObserver.disconnect();
      };
    } else {
      window.addEventListener("resize", updateSize);
      return () => window.removeEventListener("resize", updateSize);
    }
  }, [scrollContainerRef]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setPageDimensions([]);
      try {
        const dimensions = await Promise.all(Array.from({ length: doc.numPages }, async (_, index) => {
          try {
            const page = await doc.getPage(index + 1);
            const [x1, y1, x2, y2] = page.view;
            const width = x2 - x1;
            const height = y2 - y1;
            const size: PageDimensions = { width, height };
            return size;
          } catch (error) {
            console.error(`Failed to read dimensions for page ${index + 1}`, error);
            return DEFAULT_PAGE_DIMENSION;
          }
        }));

        if (!cancelled) {
          setPageDimensions(dimensions);
        }
      } catch (error) {
        console.error("Failed to load page dimensions", error);
        if (!cancelled) {
          setPageDimensions(Array.from({ length: doc.numPages }, () => DEFAULT_PAGE_DIMENSION));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [doc]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key) {
        case "ArrowLeft":
        case "PageUp":
          if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
            e.preventDefault();
          }
          break;
        case "ArrowRight":
        case "PageDown":
        case " ":
          if (currentPage < doc.numPages) {
            setCurrentPage(currentPage + 1);
            e.preventDefault();
          }
          break;
        case "Home":
          setCurrentPage(1);
          e.preventDefault();
          break;
        case "End":
          setCurrentPage(doc.numPages);
          e.preventDefault();
          break;
        case "+":
        case "=":
          setScale((s) => Math.min(s + 0.1, 5.0));
          e.preventDefault();
          break;
        case "-":
        case "_":
          setScale((s) => Math.max(s - 0.1, 0.1));
          e.preventDefault();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPage, doc.numPages]);

  const firstPageDimension = pageDimensions[0] ?? DEFAULT_PAGE_DIMENSION;

  const handleScaleChange = useCallback((newScale: ZoomCommand) => {
    const clampScale = (value: number) => Math.min(Math.max(value, 0.1), 5.0);

    if (newScale === "fit-width" || newScale === "fit-page") {
      if (!viewportSize.width) return;

      const unscaledViewport = createViewport(firstPageDimension.width, firstPageDimension.height, 1, rotation);
      if (!unscaledViewport.width || !unscaledViewport.height) return;

      const availableWidth = Math.max(viewportSize.width - PAGE_PADDING_X * 2, 50);

      if (newScale === "fit-width") {
        const scaleToFit = availableWidth / unscaledViewport.width;
        if (isFinite(scaleToFit) && scaleToFit > 0) {
          setScale(clampScale(scaleToFit));
        }
        return;
      }

      if (!viewportSize.height) return;
      const scaleForWidth = availableWidth / unscaledViewport.width;
      const scaleForHeight = viewportSize.height / unscaledViewport.height;
      const scaleToFit = Math.min(scaleForWidth, scaleForHeight);

      if (isFinite(scaleToFit) && scaleToFit > 0) {
        setScale(clampScale(scaleToFit));
      }

      return;
    }

    setScale(typeof newScale === "number" ? newScale : parseFloat(String(newScale)));
  }, [firstPageDimension, rotation, viewportSize.height, viewportSize.width]);

  const [cursorPosition, setCursorPosition] = useState<{ x: number; y: number }>();

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setCursorPosition({ x: e.clientX, y: e.clientY });
    };

    const handleMouseLeave = () => {
      setCursorPosition(void 0);
    };

    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener("mousemove", handleMouseMove);
      container.addEventListener("mouseleave", handleMouseLeave);
    }

    return () => {
      if (container) {
        container.removeEventListener("mousemove", handleMouseMove);
        container.removeEventListener("mouseleave", handleMouseLeave);
      }
    };
  }, [scrollContainerRef]);

  return (
    <div className="flex h-screen max-h-screen flex-col overflow-hidden bg-bg text-fg">
      <PdfToolbar
        currentPage={currentPage}
        totalPages={doc.numPages}
        scale={scale}
        rotation={rotation}
        onPageChange={setCurrentPage}
        onScaleChange={handleScaleChange}
        onRotationChange={setRotation}
        documentTitle={documentTitle}
        showThumbnails={showThumbnails}
        onToggleThumbnails={() => setShowThumbnails(!showThumbnails)}
        onBackToLibrary={onBackToLibrary} />

      <div className="flex flex-1 min-h-0 overflow-hidden bg-surface-2">
        {showThumbnails && (
          <ErrorBoundary name="Thumbnails">
            <PageThumbnails doc={doc} currentPage={currentPage} onPageChange={setCurrentPage} />
          </ErrorBoundary>
        )}

        <div ref={scrollContainerRef} className="flex-1 min-h-0 min-w-0 overflow-y-auto pdf-viewer-content">
          <ErrorBoundary name="PDF Viewer">
            <PdfPageList
              doc={doc}
              docId={docId}
              scale={scale}
              rotation={rotation}
              pageGap={PAGE_GAP}
              pagePaddingX={PAGE_PADDING_X}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              pageDimensions={pageDimensions}
              getScrollElement={getScrollElement} />
          </ErrorBoundary>
        </div>
      </div>

      <PdfStatusBar
        documentTitle={documentTitle}
        currentPage={currentPage}
        totalPages={doc.numPages}
        cursorPosition={cursorPosition} />
    </div>
  );
}
