import { createViewport, DEFAULT_PAGE_DIMENSION, type PageDimensions } from "marginalia-core";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useCallback, useEffect, useMemo } from "react";
import type { AnnotationTool } from "../../features/annotator/AnnotationToolSelector";
import { useVariableVirtualizer } from "../../hooks/virtual";
import { ErrorBoundary } from "../ErrorBoundary";
import { PdfPageView } from "./PdfPageView";

type PdfPageListProps = {
  doc: PDFDocumentProxy;
  docId: string;
  pageGap?: number;
  pagePaddingX?: number;
  scale: number;
  rotation: number;
  currentPage: number;
  currentTool?: AnnotationTool;
  onPageChange: (page: number) => void;
  pageDimensions: PageDimensions[];
  getScrollElement: () => HTMLElement | null;
};

export function PdfPageList(
  {
    doc,
    docId,
    pageGap = 16,
    pagePaddingX = 24,
    scale,
    rotation,
    currentPage,
    currentTool,
    onPageChange,
    pageDimensions,
    getScrollElement,
  }: PdfPageListProps,
) {
  const fallbackHeight = useMemo(() => {
    const fallbackViewport = createViewport(
      DEFAULT_PAGE_DIMENSION.width,
      DEFAULT_PAGE_DIMENSION.height,
      scale,
      rotation,
    );
    return fallbackViewport.height;
  }, [scale, rotation]);

  const pageHeights = useMemo(() => {
    if (!pageDimensions.length) return [];

    return pageDimensions.map((dimension) => {
      const viewport = createViewport(dimension.width, dimension.height, scale, rotation);
      return viewport.height;
    });
  }, [pageDimensions, rotation, scale]);

  const { totalSize, virtualItems, scrollToIndex } = useVariableVirtualizer({
    count: doc.numPages,
    getItemSize: useCallback((index: number) => {
      if (index < 0 || index >= pageHeights.length) return fallbackHeight;
      return pageHeights[index] || fallbackHeight;
    }, [fallbackHeight, pageHeights]),
    overscan: 3,
    getScrollElement,
    gap: pageGap,
  });

  useEffect(() => {
    const targetIndex = currentPage - 1;
    const pageMetricsReady = pageDimensions.length === doc.numPages;
    if (pageMetricsReady && targetIndex >= 0 && targetIndex < doc.numPages) {
      scrollToIndex(targetIndex);
    }
  }, [currentPage, doc.numPages, pageDimensions.length, scrollToIndex]);

  return (
    <div style={{ height: totalSize, position: "relative" }}>
      {virtualItems.map((vi) => (
        <div
          key={vi.key}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            transform: `translateY(${vi.start}px)`,
            padding: `0 ${pagePaddingX}px`,
          }}>
          <ErrorBoundary name={`PDF Page ${vi.index + 1}`}>
            <PdfPageView
              doc={doc}
              docId={docId}
              pageNumber={vi.index + 1}
              scale={scale}
              rotation={rotation}
              currentTool={currentTool}
              onPageClick={() => onPageChange(vi.index + 1)} />
          </ErrorBoundary>
        </div>
      ))}
    </div>
  );
}
