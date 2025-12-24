import type { PDFDocumentProxy } from "pdfjs-dist";
import { useMemo, useRef } from "react";
import { useFixedVirtualizer } from "../../hooks/virtual";
import { ErrorBoundary } from "../ErrorBoundary";
import { PdfPageView } from "./PdfPageView";

type PdfPageListProps = {
  doc: PDFDocumentProxy;
  docId: string;
  effectivePageHeightPx: number;
  pageGap?: number;
  pagePaddingX?: number;
  scale: number;
  rotation: number;
};

export function PdfPageList(
  { doc, docId, effectivePageHeightPx, pageGap = 16, pagePaddingX = 24, scale, rotation }: PdfPageListProps,
) {
  const parentRef = useRef<HTMLDivElement | null>(null);

  const itemSize = useMemo(() => Math.ceil(effectivePageHeightPx + pageGap), [effectivePageHeightPx, pageGap]);

  const { totalSize, virtualItems } = useFixedVirtualizer({
    count: doc.numPages,
    estimateSize: itemSize,
    overscan: 3,
    getScrollElement: () => parentRef.current,
  });

  return (
    <div ref={parentRef} style={{ height: "100%", overflow: "auto" }}>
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
              <PdfPageView doc={doc} docId={docId} pageNumber={vi.index + 1} scale={scale} rotation={rotation} />
            </ErrorBoundary>
          </div>
        ))}
      </div>
    </div>
  );
}
