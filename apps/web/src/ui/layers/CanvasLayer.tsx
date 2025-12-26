import type { PDFPageProxy } from "pdfjs-dist";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { useEffect, useRef } from "react";

export function CanvasLayer({ page, viewport }: { page: PDFPageProxy; viewport: PageViewport }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.ceil(viewport.width * dpr);
    canvas.height = Math.ceil(viewport.height * dpr);

    ctx.scale(dpr, dpr);

    const renderTask = page.render({ canvasContext: ctx, viewport, canvas });

    return () => {
      renderTask.cancel();
    };
  }, [page, viewport]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: `${Math.ceil(viewport.width)}px`,
        height: `${Math.ceil(viewport.height)}px`,
      }} />
  );
}
