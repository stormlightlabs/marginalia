import {
  type Annotation,
  type AppState,
  type AreaNoteAnnotation,
  type Color,
  createNote,
  docId as toDocId,
  type HighlightAnnotation,
  isHighlightAnnotation,
  type QuadPoints,
  type Rect,
} from "marginalia-core";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { AnnotationTool } from "../../features/annotator/AnnotationToolSelector";
import { AreaNoteTool } from "../../features/annotator/AreaNoteTool";
import { HighlightToolbar } from "../../features/annotator/HighlightToolbar";
import { SelectionLayer } from "../../features/annotator/SelectionLayer";
import { UserAnnotationLayer } from "../../features/annotator/UserAnnotationLayer";
import { useAppStore, useAppStoreActions } from "../../hooks/store";
import { AnnotationLayer } from "../layers/AnnotationLayer";
import { CanvasLayer } from "../layers/CanvasLayer";
import { TextLayer } from "../layers/TextLayer";
import { LoadingSpinner } from "../LoadingSpinner";

type PdfPageViewProps = {
  doc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotation: number;
  docId: string;
  currentTool?: AnnotationTool;
  onPageClick?: () => void;
};

type TextSelectionData = { text: string; quadPoints: QuadPoints[]; rects: Rect[]; page: number };

export function PdfPageView(
  { doc, pageNumber, scale, rotation, docId, currentTool = "select", onPageClick }: PdfPageViewProps,
) {
  const [page, setPage] = useState<PDFPageProxy | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [selection, setSelection] = useState<TextSelectionData | null>(null);
  const [toolbarPosition, setToolbarPosition] = useState<{ x: number; y: number } | null>(null);

  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);

  const docIdValue = useMemo(() => toDocId(docId), [docId]);
  const pageIndex = pageNumber - 1;
  const selectAnnotationIds = useCallback(
    (state: AppState) => state.annotations.byPage.get(`${docIdValue}:${pageIndex}`),
    [docIdValue, pageIndex],
  );
  const annotationIds = useAppStore(selectAnnotationIds);
  const annotationsMap = useAppStore((state) => state.annotations.annotations);
  const notesMap = useAppStore((state) => state.notes.notes);
  const selectedAnnotationId = useAppStore((state) => state.viewer.selectedAnnotationId);
  const hoveredAnnotationId = useAppStore((state) => state.viewer.hoveredAnnotationId);
  const annotations = useMemo<Annotation[]>(() => {
    if (!annotationIds) return [];
    const result: Annotation[] = [];
    annotationIds.forEach((id) => {
      const annotation = annotationsMap.get(id);
      if (annotation) {
        result.push(annotation);
      }
    });
    return result;
  }, [annotationIds, annotationsMap]);
  const { addAnnotation, addNote, selectAnnotation, hoverAnnotation, updateAnnotation, deleteAnnotation } =
    useAppStoreActions();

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

  const w = useMemo(() => (viewport ? Math.ceil(viewport.width) : 0), [viewport]);
  const h = useMemo(() => (viewport ? Math.ceil(viewport.height) : 0), [viewport]);

  const handleSelectionComplete = useCallback((selectionData: TextSelectionData) => {
    setSelection(selectionData);

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const annotation: HighlightAnnotation = {
      id,
      type: "highlight",
      docId: docIdValue,
      page: selectionData.page,
      quadPoints: selectionData.quadPoints,
      rects: selectionData.rects,
      color: "#fff59d",
      quotedText: selectionData.text,
      createdAt: now,
      updatedAt: now,
    };
    addAnnotation(annotation);
    setActiveHighlightId(id);

    const nativeSelection = window.getSelection();
    if (nativeSelection && nativeSelection.rangeCount > 0) {
      const range = nativeSelection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setToolbarPosition({ x: rect.left + rect.width / 2, y: rect.top });
    }
  }, [docIdValue, addAnnotation]);

  const handleUpdateHighlightColor = useCallback((color: Color) => {
    if (activeHighlightId) {
      updateAnnotation(activeHighlightId, { color });
    }
  }, [activeHighlightId, updateAnnotation]);

  const handleCreateHighlight = useCallback((color: Color, createNoteWithHighlight: boolean) => {
    if (!activeHighlightId || !selection) return;

    updateAnnotation(activeHighlightId, { color });

    if (createNoteWithHighlight) {
      const noteId = crypto.randomUUID();
      updateAnnotation(activeHighlightId, { noteId });

      const anchor = { docId: docIdValue, page: selection.page, rect: selection.rects[0] as Rect | undefined };
      const note = createNote(noteId, {
        title: selection.text.slice(0, 50) + (selection.text.length > 50 ? "..." : ""),
        body: `> ${selection.text}\n\n`,
        anchors: [{ docId: anchor.docId, page: anchor.page, rect: anchor.rect }],
      });
      addNote(note);
    }

    window.getSelection()?.removeAllRanges();
    setSelection(null);
    setToolbarPosition(null);
    setActiveHighlightId(null);
  }, [activeHighlightId, selection, updateAnnotation, addNote, docIdValue]);

  const handleCancelHighlight = useCallback(() => {
    if (activeHighlightId) {
      deleteAnnotation(activeHighlightId);
    }
    window.getSelection()?.removeAllRanges();
    setSelection(null);
    setToolbarPosition(null);
    setActiveHighlightId(null);
  }, [activeHighlightId, deleteAnnotation]);

  const handleAreaNoteComplete = useCallback((data: { rect: Rect; page: number }) => {
    const noteId = crypto.randomUUID();
    const now = new Date().toISOString();

    const annotation: AreaNoteAnnotation = {
      id: crypto.randomUUID(),
      type: "area-note",
      docId: docIdValue,
      page: data.page,
      rect: data.rect,
      noteId,
      createdAt: now,
      updatedAt: now,
    };

    addAnnotation(annotation);

    const anchor = { docId: docIdValue, page: data.page, rect: data.rect };
    const note = createNote(noteId, { title: "Area Note", body: "", anchors: [anchor] });
    addNote(note);
    selectAnnotation(annotation.id);
  }, [addAnnotation, addNote, docIdValue, selectAnnotation]);

  const handleAnnotationMove = useCallback((annotationId: string, newRect: Rect) => {
    updateAnnotation(annotationId, { rect: newRect });
  }, [updateAnnotation]);

  const handleContainerClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (currentTool !== "select") return;

    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) {
      return;
    }

    if (!viewport) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const annotation of annotations) {
      if (isHighlightAnnotation(annotation)) {
        if (annotation.quadPoints?.length) {
          for (const quad of annotation.quadPoints) {
            const [q1, , q3] = quad;
            const [p1x, p1y] = viewport.convertToViewportPoint(q1.x, q1.y);
            const [p3x, p3y] = viewport.convertToViewportPoint(q3.x, q3.y);

            const minX = Math.min(p1x, p3x);
            const maxX = Math.max(p1x, p3x);
            const minY = Math.min(p1y, p3y);
            const maxY = Math.max(p1y, p3y);

            if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
              selectAnnotation(annotation.id);
              e.stopPropagation();
              return;
            }
          }
        } else if (annotation.rects?.length) {
          for (const r of annotation.rects) {
            const [rx1, ry1] = viewport.convertToViewportPoint(r.x1, r.y1);
            const [rx2, ry2] = viewport.convertToViewportPoint(r.x2, r.y2);
            const minX = Math.min(rx1, rx2);
            const maxX = Math.max(rx1, rx2);
            const minY = Math.min(ry1, ry2);
            const maxY = Math.max(ry1, ry2);

            if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
              selectAnnotation(annotation.id);
              e.stopPropagation();
              return;
            }
          }
        }
      }
    }

    onPageClick?.();
  }, [annotations, viewport, selectAnnotation, onPageClick, currentTool]);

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
    <>
      <div
        style={{
          position: "relative",
          width: w,
          height: h,
          margin: "0 auto",
          boxShadow: "0 2px 12px rgba(0,0,0,0.12)",
          background: "white",
        }}
        data-page-number={pageNumber}
        onClick={handleContainerClick}>
        <CanvasLayer page={page} viewport={viewport} />
        <TextLayer page={page} viewport={viewport} />
        <AnnotationLayer page={page} viewport={viewport} />
        <UserAnnotationLayer
          viewport={viewport}
          pageNumber={pageNumber}
          annotations={annotations}
          notes={notesMap}
          selectedAnnotationId={selectedAnnotationId}
          hoveredAnnotationId={hoveredAnnotationId}
          onAnnotationHover={hoverAnnotation}
          onAnnotationClick={selectAnnotation}
          onAnnotationMove={handleAnnotationMove} />
        {currentTool === "select" && (
          <SelectionLayer
            viewport={viewport}
            pageNumber={pageNumber}
            currentTool={currentTool}
            onSelectionComplete={handleSelectionComplete} />
        )}
        {currentTool === "area-note" && (
          <AreaNoteTool
            viewport={viewport}
            pageNumber={pageNumber}
            onAreaNoteComplete={handleAreaNoteComplete}
            isActive={true} />
        )}
      </div>

      {selection && toolbarPosition && (
        <HighlightToolbar
          selectedText={selection.text}
          onCreateHighlight={handleCreateHighlight}
          onColorChange={handleUpdateHighlightColor}
          onCancel={handleCancelHighlight}
          position={toolbarPosition} />
      )}
    </>
  );
}
