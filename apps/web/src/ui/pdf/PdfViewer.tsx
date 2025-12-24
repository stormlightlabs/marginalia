import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useMemo, useState } from "react";
import { PageThumbnails } from "../controls/PageThumbnails";
import { PdfToolbar } from "../controls/PdfToolbar";
import { ErrorBoundary } from "../ErrorBoundary";
import { PdfPageList } from "./PdfPageList";

export interface PdfViewerProps {
  doc: PDFDocumentProxy;
  docId: string;
  documentTitle?: string;
  initialPage?: number;
  initialScale?: number;
  initialRotation?: number;
}

export function PdfViewer(
  { doc, docId, documentTitle, initialPage = 1, initialScale = 1.0, initialRotation = 0 }: PdfViewerProps,
) {
  const clampedInitialPage = Math.max(1, Math.min(initialPage, doc.numPages));

  const [currentPage, setCurrentPage] = useState(clampedInitialPage);
  const [scale, setScale] = useState(initialScale);
  const [rotation, setRotation] = useState(initialRotation);
  const [basePageHeight, setBasePageHeight] = useState(842);
  const [showThumbnails, setShowThumbnails] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const page = await doc.getPage(1);
        if (cancelled) return;

        const viewport = page.getViewport({ scale: 1.0, rotation: 0 });
        setBasePageHeight(viewport.height);
      } catch (error) {
        console.error("Failed to load first page for dimensions:", error);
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

  const effectivePageHeightPx = useMemo(() => {
    return basePageHeight * scale;
  }, [basePageHeight, scale]);

  const handleScaleChange = (newScale: number | string) => {
    if (newScale === "fit-width" || newScale === "fit-page") {
      // TODO: Calculate based on actual container dimensions
      setScale(newScale === "fit-width" ? 1.2 : 1.0);
    } else {
      setScale(typeof newScale === "number" ? newScale : parseFloat(newScale));
    }
  };

  return (
    <div className="flex flex-col h-screen bg-bg text-fg">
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
        onToggleThumbnails={() => setShowThumbnails(!showThumbnails)} />

      <div className="flex flex-1 overflow-hidden">
        {showThumbnails && (
          <ErrorBoundary name="Thumbnails">
            <PageThumbnails doc={doc} currentPage={currentPage} onPageChange={setCurrentPage} />
          </ErrorBoundary>
        )}

        <div className="flex-1 overflow-hidden">
          <ErrorBoundary name="PDF Viewer">
            <PdfPageList
              doc={doc}
              docId={docId}
              effectivePageHeightPx={effectivePageHeightPx}
              scale={scale}
              rotation={rotation}
              pageGap={16}
              pagePaddingX={24} />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
