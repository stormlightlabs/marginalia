import type { PDFPageProxy } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { useEffect, useRef } from "react";

export function TextLayer({ page, viewport }: { page: PDFPageProxy; viewport: PageViewport }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // TODO: implement pdf.js TextLayer builder here
    el.innerHTML = "";
  }, [page, viewport]);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "auto",
        // NOTE: pdf.js text layer typically expects these:
        transformOrigin: "0 0",
      }} />
  );
}
