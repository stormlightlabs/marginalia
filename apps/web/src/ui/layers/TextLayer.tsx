import { renderTextLayer } from "marginalia-adapter";
import type { PDFPageProxy } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { useEffect, useRef } from "react";

export function TextLayer({ page, viewport }: { page: PDFPageProxy; viewport: PageViewport }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    (async () => {
      try {
        cleanup = await renderTextLayer(el, page, viewport);
        if (cancelled && cleanup) {
          cleanup();
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to render text layer:", error);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (cleanup) {
        cleanup();
      }
    };
  }, [page, viewport]);

  return <div ref={ref} className="text-layer" />;
}
