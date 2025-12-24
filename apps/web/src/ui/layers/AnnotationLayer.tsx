import type { PDFPageProxy } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";

export function AnnotationLayer(_props: { page: PDFPageProxy; viewport: PageViewport }) {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "auto" }}>
      {/* TODO: PDF native annotations (links/forms) */}
    </div>
  );
}
