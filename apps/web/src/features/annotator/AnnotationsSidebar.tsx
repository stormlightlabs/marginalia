import type { Annotation, DocId } from "marginalia-core";
import { createNote, isAreaNoteAnnotation, isHighlightAnnotation } from "marginalia-core";
import { useMemo } from "react";
import { useContextMenu } from "../../hooks/context-menu";
import { useAppStore, useAppStoreActions } from "../../hooks/store";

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
  const {
    deleteAnnotation,
    updateAnnotation,
    selectAnnotation,
    addNote,
    updateAnnotation: updateAnn,
    toggleAnnotationSelection,
    clearAnnotationSelection,
    bulkDeleteAnnotations,
    bulkUpdateAnnotations,
  } = useAppStoreActions();
  const selectedAnnotationId = useAppStore((state) => state.viewer.selectedAnnotationId);
  const selectedAnnotationIds = useAppStore((state) => state.viewer.selectedAnnotationIds);
  const isMultiSelectMode = selectedAnnotationIds.size > 0;

  const handleCreateNote = (annotationId: string) => {
    const annotation = annotations.find((a) => a.id === annotationId);
    if (!annotation) return;

    const noteId = crypto.randomUUID();
    const note = createNote(noteId, {
      anchors: [{
        docId,
        page: "page" in annotation ? annotation.page : undefined,
        rect: isAreaNoteAnnotation(annotation) ? annotation.rect : undefined,
      }],
    });

    addNote(note);

    if (isHighlightAnnotation(annotation)) {
      updateAnn(annotationId, { noteId });
    } else if (isAreaNoteAnnotation(annotation)) {
      updateAnn(annotationId, { noteId });
    }
  };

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

  const handleBulkDelete = () => {
    if (window.confirm(`Delete ${selectedAnnotationIds.size} annotations?`)) {
      bulkDeleteAnnotations(Array.from(selectedAnnotationIds));
      clearAnnotationSelection();
    }
  };

  const handleBulkColorChange = (color: string) => {
    bulkUpdateAnnotations(Array.from(selectedAnnotationIds), { color });
  };

  return (
    <div className="flex flex-col h-full">
      {isMultiSelectMode && (
        <div className="flex items-center justify-between px-4 py-2 bg-primary/50 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-primary">{selectedAnnotationIds.size} selected</span>
            <button
              onClick={() => clearAnnotationSelection()}
              className="text-xs text-text-2 hover:text-text-1 underline">
              Clear
            </button>
          </div>
          <div className="flex items-center gap-1">
            {/* Color picker for bulk update */}
            <div className="relative group">
              <button
                className="p-1.5 text-text-2 hover:text-text-1 hover:bg-surface-2 rounded transition-colors"
                title="Change color">
                <i className="i-bi-palette w-4 h-4" />
              </button>
              <div className="absolute right-0 mt-1 bg-surface-1 border border-border rounded shadow-lg p-2 hidden group-hover:block z-10">
                <div className="flex gap-1">
                  {HIGHLIGHT_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => handleBulkColorChange(c)}
                      className="w-6 h-6 rounded hover:ring-2 ring-primary transition-all"
                      style={{ backgroundColor: c }}
                      title={`Change to ${c}`} />
                  ))}
                </div>
              </div>
            </div>
            <button
              onClick={handleBulkDelete}
              className="p-1.5 text-text-2 hover:text-danger hover:bg-surface-2 rounded transition-colors"
              title="Delete selected">
              <i className="i-bi-trash w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between p-4 border-b border-border">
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
            <div className="flex flex-col items-center justify-center h-full text-center p-4">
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
                    className={`p-4 text-xs font-semibold sticky top-0 bg-surface-1 border-b border-border ${
                      currentPage === page + 1 ? "text-primary" : "text-text-2"
                    }`}>
                    Page {page + 1}
                  </div>

                  <div className="space-y-2 p-2">
                    {pageAnnotations.map((annotation) => (
                      <AnnotationItem
                        key={annotation.id}
                        annotation={annotation}
                        isSelected={selectedAnnotationId === annotation.id}
                        isMultiSelected={selectedAnnotationIds.has(annotation.id)}
                        onClick={(e) => {
                          if (e.shiftKey || e.ctrlKey || e.metaKey) {
                            toggleAnnotationSelection(annotation.id);
                          } else {
                            selectAnnotation(annotation.id);
                            clearAnnotationSelection();
                            onNavigateToAnnotation(page + 1);
                          }
                        }}
                        onToggleSelect={() => toggleAnnotationSelection(annotation.id)}
                        onDelete={() => deleteAnnotation(annotation.id)}
                        onColorChange={(color) => updateAnnotation(annotation.id, { color })}
                        onCreateNote={handleCreateNote} />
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

type AnnotationItemProps = {
  annotation: Annotation;
  isSelected: boolean;
  isMultiSelected: boolean;
  onClick: (e: React.MouseEvent) => void;
  onToggleSelect: () => void;
  onDelete: () => void;
  onColorChange: (color: string) => void;
  onCreateNote?: (annotationId: string) => void;
};

// TODO: move to shared constants
const HIGHLIGHT_COLORS = ["#fff59d", "#a7ffeb", "#f48fb1", "#ce93d8", "#ffab91"];

function AnnotationItem(
  { annotation, isSelected, isMultiSelected, onClick, onToggleSelect, onDelete, onColorChange, onCreateNote }:
    AnnotationItemProps,
) {
  const { showContextMenu, ContextMenuComponent } = useContextMenu();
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

  const handleContextMenu = (e: React.MouseEvent) => {
    const quotedText = isHighlightAnnotation(annotation) ? annotation.quotedText : null;

    showContextMenu(e, [
      { label: "Select", icon: "i-bi-cursor", onClick: () => onClick(e) },
      { separator: true },
      {
        label: hasNote ? "View Note" : "Add Note",
        icon: "i-bi-file-text",
        onClick: () => onCreateNote?.(annotation.id),
        disabled: !onCreateNote,
      },
      { label: "Change Color", icon: "i-bi-palette", onClick: () => {}, disabled: true },
      { separator: true },
      {
        label: "Copy Text",
        icon: "i-bi-clipboard",
        onClick: () => {
          if (quotedText) {
            navigator.clipboard.writeText(quotedText);
          }
        },
        disabled: !quotedText,
      },
      { separator: true },
      { label: "Delete", icon: "i-bi-trash", onClick: () => onDelete(), danger: true },
    ]);
  };

  return (
    <>
      {ContextMenuComponent}
      <div
        className={`w-full px-3 py-2 rounded transition-colors group ring-1 ring-surface-2 ${
          isSelected
            ? "bg-surface-2 ring-primary"
            : isMultiSelected
            ? "bg-primary/10 ring-primary"
            : "hover:bg-surface-2"
        }`}
        onContextMenu={handleContextMenu}>
        <div className="flex items-start gap-2">
          {/* Multi-select checkbox */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect();
            }}
            className="shrink-0 mt-0.5">
            <div
              className={`w-4 h-4 rounded bg-primary border-2 flex items-center justify-center transition-colors ${
                isMultiSelected ? "border-info hover:border-primary" : "border-info hover:border-primary"
              }`}>
              {isMultiSelected && <i className="i-bi-check text-white w-3 h-3" />}
            </div>
          </button>

          <button
            onClick={(e) => onClick(e)}
            className="flex-1 min-w-0 text-left flex items-start gap-2"
            title="Select annotation">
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
          </button>

          <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            {/* Color picker dropdown */}
            <div className="relative group/colors">
              <button
                className="p-1 text-text-2 hover:text-text-1 hover:bg-surface-3 rounded transition-colors"
                title="Change color">
                <i className="i-bi-palette w-3.5 h-3.5" />
              </button>

              <div className="absolute right-0 mt-1 bg-surface-1 border border-border rounded shadow-lg p-2 hidden group-hover/colors:block z-10">
                <div className="flex gap-1">
                  {HIGHLIGHT_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={(e) => {
                        e.stopPropagation();
                        onColorChange(c);
                      }}
                      className="w-6 h-6 rounded hover:ring-2 ring-primary transition-all"
                      style={{ backgroundColor: c }}
                      title={`Change to ${c}`} />
                  ))}
                </div>
              </div>
            </div>

            {/* Delete button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-1 text-text-2 hover:text-danger hover:bg-surface-3 rounded transition-colors"
              title="Delete annotation">
              <i className="i-bi-trash w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
