import type { Annotation, DocId } from "pdfstorm-core";
import { isAreaNoteAnnotation, isHighlightAnnotation } from "pdfstorm-core";
import { useMemo } from "react";

type AnnotationsSidebarProps = {
  annotations: Annotation[];
  docId: DocId;
  currentPage: number;
  totalPages: number;
  onNavigateToAnnotation: (page: number) => void;
  onClose?: () => void;
};

export function AnnotationsSidebar(
  { annotations, docId, currentPage, totalPages: _, onNavigateToAnnotation, onClose }: AnnotationsSidebarProps,
) {
  const annotationsByPage = useMemo(() => {
    const grouped = new Map<number, Annotation[]>();

    for (const annotation of annotations) {
      if ((isHighlightAnnotation(annotation) || isAreaNoteAnnotation(annotation)) && annotation.docId === docId) {
        const page = annotation.page;
        const existing = grouped.get(page) || [];
        existing.push(annotation);
        grouped.set(page, existing);
      }
    }

    const sorted = new Map([...grouped.entries()].sort((a, b) => a[0] - b[0]));
    return sorted;
  }, [annotations, docId]);

  const totalAnnotations = useMemo(() => {
    let count = 0;
    for (const pageAnnotations of annotationsByPage.values()) {
      count += pageAnnotations.length;
    }
    return count;
  }, [annotationsByPage]);

  return (
    <div className="flex flex-col h-full bg-surface-1 border-r border-border" style={{ width: 320 }}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div>
          <h2 className="text-sm font-semibold text-text-1">Annotations</h2>
          <p className="text-xs text-text-2">
            {totalAnnotations} {totalAnnotations === 1 ? "annotation" : "annotations"}
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 text-text-2 hover:text-text-1 hover:bg-surface-2 rounded transition-colors"
            title="Close sidebar">
            <i className="i-bi-x w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {annotationsByPage.size === 0
          ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <i className="i-bi-sticky w-12 h-12 text-text-3 mb-3" />
              <p className="text-sm text-text-2 mb-1">No annotations yet</p>
              <p className="text-xs text-text-3">
                Select text to highlight or use Area Note tool to create annotations
              </p>
            </div>
          )
          : (
            <div className="py-2">
              {Array.from(annotationsByPage.entries()).map(([page, pageAnnotations]) => (
                <div key={page} className="mb-4">
                  <div
                    className={`px-4 py-2 text-xs font-semibold sticky top-0 bg-surface-1 border-b border-border ${
                      currentPage === page + 1 ? "text-primary" : "text-text-2"
                    }`}>
                    Page {page + 1}
                  </div>

                  <div className="space-y-1 px-2 py-1">
                    {pageAnnotations.map((annotation) => (
                      <AnnotationItem
                        key={annotation.id}
                        annotation={annotation}
                        onClick={() => onNavigateToAnnotation(page + 1)} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

type AnnotationItemProps = { annotation: Annotation; onClick: () => void };

function AnnotationItem({ annotation, onClick }: AnnotationItemProps) {
  const preview = useMemo(() => {
    if (isHighlightAnnotation(annotation)) {
      return annotation.quotedText || "Highlighted text";
    }
    if (isAreaNoteAnnotation(annotation)) {
      return "Area Note";
    }
    return "Annotation";
  }, [annotation]);

  const color = useMemo(() => {
    if (isHighlightAnnotation(annotation)) {
      return annotation.color || "#fff59d";
    }
    if (isAreaNoteAnnotation(annotation)) {
      return annotation.color || "#ffcc80";
    }
    return "#e0e0e0";
  }, [annotation]);

  const icon = useMemo(() => {
    if (isHighlightAnnotation(annotation)) {
      return "i-bi-highlighter";
    }
    if (isAreaNoteAnnotation(annotation)) {
      return "i-bi-bounding-box";
    }
    return "i-bi-sticky";
  }, [annotation]);

  const hasNote = useMemo(() => {
    if (isHighlightAnnotation(annotation)) {
      return !!annotation.noteId;
    }
    if (isAreaNoteAnnotation(annotation)) {
      return true;
    }
    return false;
  }, [annotation]);

  return (
    <button onClick={onClick} className="w-full text-left px-3 py-2 rounded hover:bg-surface-2 transition-colors group">
      <div className="flex items-start gap-2">
        <div className="w-3 h-3 rounded-sm shrink-0 mt-0.5" style={{ backgroundColor: color }} />

        <div className="flex-1 min-w-0">
          <p className="text-sm text-text-1 line-clamp-2 mb-1">{preview}</p>

          <div className="flex items-center gap-2 text-xs text-text-3">
            <i className={`${icon} w-3 h-3`} />
            {hasNote && (
              <>
                <span>•</span>
                <i className="i-bi-file-text w-3 h-3" />
                <span>Note</span>
              </>
            )}
          </div>
        </div>

        <i className="i-bi-arrow-right w-4 h-4 text-text-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1" />
      </div>
    </button>
  );
}
