import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { useEffect, useMemo, useState } from "react";

import { AnnotationLayer } from "../layers/AnnotationLayer";
import { CanvasLayer } from "../layers/CanvasLayer";
import { TextLayer } from "../layers/TextLayer";
import { LoadingSpinner } from "../LoadingSpinner";

export type PdfPageViewProps = { doc: PDFDocumentProxy; pageNumber: number; scale: number; rotation: number };

export function PdfPageView({ doc, pageNumber, scale, rotation }: PdfPageViewProps) {
  const [page, setPage] = useState<PDFPageProxy | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const p = await doc.getPage(pageNumber);
        if (!cancelled) setPage(p);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [doc, pageNumber]);

  const viewport = useMemo(() => {
    if (!page) return null;
    return page.getViewport({ scale, rotation });
  }, [page, scale, rotation]);

  const w = useMemo(() => viewport ? Math.ceil(viewport.width) : 0, [viewport]);
  const h = useMemo(() => viewport ? Math.ceil(viewport.height) : 0, [viewport]);

  if (error) {
    return (
      <div style={{ padding: 12 }}>
        <strong>Page {pageNumber} failed</strong>
        <div style={{ whiteSpace: "pre-wrap" }}>{error.message}</div>
      </div>
    );
  }

  if (!page || !viewport) {
    return (
      <div className="flex justify-center items-center p-12 min-h-50">
        <LoadingSpinner size="lg" label={`Loading page ${pageNumber}...`} />
      </div>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width: w,
        height: h,
        margin: "0 auto",
        boxShadow: "0 2px 12px rgba(0,0,0,0.12)",
        background: "white",
      }}
      data-page-number={pageNumber}>
      <CanvasLayer page={page} viewport={viewport} />
      <TextLayer page={page} viewport={viewport} />
      <AnnotationLayer page={page} viewport={viewport} />
    </div>
  );
}
