import {
  type Annotation,
  type AppState,
  type AreaNoteAnnotation,
  type Color,
  createNote,
  docId as toDocId,
  type HighlightAnnotation,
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

  const docIdValue = useMemo(() => toDocId(docId), [docId]);
  const pageIndex = pageNumber - 1;
  const selectAnnotationIds = useCallback(
    (state: AppState) => state.annotations.byPage.get(`${docIdValue}:${pageIndex}`),
    [docIdValue, pageIndex],
  );
  const annotationIds = useAppStore(selectAnnotationIds);
  const annotationsMap = useAppStore((state) => state.annotations.annotations);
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
  const { addAnnotation, addNote, selectAnnotation, hoverAnnotation, updateAnnotation } = useAppStoreActions();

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

    const nativeSelection = window.getSelection();
    if (nativeSelection && nativeSelection.rangeCount > 0) {
      const range = nativeSelection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setToolbarPosition({ x: rect.left + rect.width / 2, y: rect.top });
    }
  }, []);

  const handleCreateHighlight = useCallback((color: Color, createNoteWithHighlight: boolean) => {
    if (!selection) return;

    const noteId = createNoteWithHighlight ? crypto.randomUUID() : undefined;
    const now = new Date().toISOString();

    const annotation: HighlightAnnotation = {
      id: crypto.randomUUID(),
      type: "highlight",
      docId: docIdValue,
      page: selection.page,
      quadPoints: selection.quadPoints,
      rects: selection.rects,
      color,
      quotedText: selection.text,
      noteId,
      createdAt: now,
      updatedAt: now,
    };

    addAnnotation(annotation);

    if (createNoteWithHighlight && noteId) {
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
  }, [selection, addAnnotation, addNote, docIdValue]);

  const handleCancelHighlight = useCallback(() => {
    window.getSelection()?.removeAllRanges();
    setSelection(null);
    setToolbarPosition(null);
  }, []);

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
  }, [addAnnotation, addNote, docIdValue]);

  const handleAnnotationMove = useCallback((annotationId: string, newRect: Rect) => {
    updateAnnotation(annotationId, { rect: newRect });
  }, [updateAnnotation]);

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
        onClick={onPageClick}>
        <CanvasLayer page={page} viewport={viewport} />
        <TextLayer page={page} viewport={viewport} />
        <AnnotationLayer page={page} viewport={viewport} />
        <UserAnnotationLayer
          viewport={viewport}
          pageNumber={pageNumber}
          annotations={annotations}
          selectedAnnotationId={selectedAnnotationId}
          hoveredAnnotationId={hoveredAnnotationId}
          onAnnotationHover={hoverAnnotation}
          onAnnotationClick={selectAnnotation}
          onAnnotationMove={handleAnnotationMove} />
        {currentTool === "select" && (
          <SelectionLayer viewport={viewport} pageNumber={pageNumber} onSelectionComplete={handleSelectionComplete} />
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
          onCancel={handleCancelHighlight}
          position={toolbarPosition} />
      )}
    </>
  );
}
