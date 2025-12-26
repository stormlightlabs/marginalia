import { renderPageToImage } from "marginalia-adapter";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useMemo, useRef, useState } from "react";
import { LoadingSpinner } from "../LoadingSpinner";

type PageThumbnailsProps = {
  doc: PDFDocumentProxy;
  currentPage: number;
  onPageChange: (page: number) => void;
  thumbnailScale?: number;
  maxVisible?: number;
};

type ThumbnailState = { canvas: HTMLCanvasElement | null; loading: boolean; error: Error | null };

/**
 * Page thumbnails sidebar component
 *
 * Renders a vertical list of page thumbnails with lazy loading.
 * Only visible thumbnails are rendered to optimize performance.
 */
export function PageThumbnails(
  { doc, currentPage, onPageChange, thumbnailScale = 0.15, maxVisible = 10 }: PageThumbnailsProps,
) {
  const [thumbnails, setThumbnails] = useState<Map<number, ThumbnailState>>(new Map());
  const containerRef = useRef<HTMLDivElement>(null);
  const currentPageRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (currentPageRef.current && typeof currentPageRef.current.scrollIntoView === "function") {
      currentPageRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [currentPage]);

  const visibleRange = useMemo(() => {
    const halfVisible = Math.floor(maxVisible / 2);
    const start = Math.max(1, currentPage - halfVisible);
    const end = Math.min(doc.numPages, start + maxVisible - 1);
    return { start, end };
  }, [currentPage, maxVisible, doc.numPages]);

  useEffect(() => {
    const { start, end } = visibleRange;

    for (let pageNum = start; pageNum <= end; pageNum++) {
      if (!thumbnails.has(pageNum)) {
        setThumbnails((prev) => new Map(prev).set(pageNum, { canvas: null, loading: true, error: null }));

        (async () => {
          try {
            const page = await doc.getPage(pageNum);
            const canvas = await renderPageToImage(page, thumbnailScale);

            setThumbnails((prev) => {
              const next = new Map(prev);
              next.set(pageNum, { canvas, loading: false, error: null });
              return next;
            });
          } catch (error) {
            setThumbnails((prev) => {
              const next = new Map(prev);
              next.set(pageNum, {
                canvas: null,
                loading: false,
                error: error instanceof Error ? error : new Error(String(error)),
              });
              return next;
            });
          }
        })();
      }
    }
  }, [doc, visibleRange, thumbnailScale, thumbnails]);

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-2 p-2 overflow-y-auto bg-bg border-r border-border"
      style={{ width: 180, height: "100%" }}>
      {Array.from({ length: doc.numPages }, (_, i) => i + 1).map((pageNum) => {
        const thumb = thumbnails.get(pageNum);
        const isCurrent = pageNum === currentPage;
        const isVisible = pageNum >= visibleRange.start && pageNum <= visibleRange.end;

        return (
          <button
            key={pageNum}
            ref={isCurrent ? currentPageRef : null}
            onClick={() => onPageChange(pageNum)}
            className={`
              flex flex-col items-center p-2 rounded border-2 transition-all
              ${isCurrent ? "border-blue-500 bg-blue-50" : "border-border bg-bg hover:border-blue-300"}
            `}
            style={{ height: 140 }}>
            <div className="text-xs font-medium text-fg text-center mb-2">Page {pageNum}</div>
            {isVisible && (
              <div className="flex items-center justify-center flex-1 w-full">
                {thumb?.loading && <LoadingSpinner size="md" variant="dots" />}
                {thumb?.error && <div className="text-xs text-red-600">Error</div>}
                {thumb?.canvas && (
                  <img
                    src={thumb.canvas.toDataURL()}
                    alt={`Page ${pageNum} thumbnail`}
                    className="max-w-full max-h-full h-auto object-contain shadow-sm" />
                )}
                {!thumb && <div className="text-xs text-fg opacity-50">...</div>}
              </div>
            )}
            {!isVisible && (
              <div className="flex items-center justify-center flex-1 w-full">
                <div className="text-xs text-fg opacity-30">•</div>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
