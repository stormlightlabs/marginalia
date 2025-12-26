import { renderAnnotationLayer } from "marginalia-adapter";
import type { PDFPageProxy } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { useEffect, useRef } from "react";

export function AnnotationLayer({ page, viewport }: { page: PDFPageProxy; viewport: PageViewport }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    (async () => {
      try {
        cleanup = await renderAnnotationLayer(el, page, viewport, {
          onLinkClick: (url) => {
            console.log("Link clicked:", url);
            window.open(url, "_blank", "noopener,noreferrer");
          },
          // TODO: Implement internal navigation when we have page navigation
          onDestinationClick: (dest) => {
            console.log("Destination clicked:", dest);
          },
        });
        if (cancelled && cleanup) {
          cleanup();
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to render annotation layer:", error);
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

  return <div ref={ref} className="annotation-layer" style={{ pointerEvents: "none" }} />;
}
