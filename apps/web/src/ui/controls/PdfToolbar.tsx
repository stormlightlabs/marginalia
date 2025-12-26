import type { Annotation, DocId, Note } from "marginalia-core";
import type { AnnotationTool } from "../../features/annotator/AnnotationToolSelector";
import { AnnotationToolSelector } from "../../features/annotator/AnnotationToolSelector";
import { ExportButton } from "./ExportButton";
import { PageControls } from "./PageControls";
import { RotateButton } from "./Rotate";
import { type ZoomCommand, ZoomControls } from "./ZoomControls";

type PdfToolbarProps = {
  currentPage: number;
  totalPages: number;
  scale: number;
  rotation: number;
  currentTool: AnnotationTool;
  onPageChange: (page: number) => void;
  onScaleChange: (scale: ZoomCommand) => void;
  onRotationChange: (rotation: number) => void;
  onToolChange: (tool: AnnotationTool) => void;
  documentTitle?: string;
  showThumbnails?: boolean;
  onToggleThumbnails?: () => void;
  showAnnotations?: boolean;
  onToggleAnnotations?: () => void;
  onBackToLibrary?: () => void;
  annotations?: Annotation[];
  notes?: Note[];
  docId?: DocId;
};

export function PdfToolbar(
  {
    currentPage,
    totalPages,
    scale,
    rotation,
    currentTool,
    onPageChange,
    onScaleChange,
    onRotationChange,
    onToolChange,
    documentTitle,
    showThumbnails,
    onToggleThumbnails,
    showAnnotations,
    onToggleAnnotations,
    onBackToLibrary,
    annotations = [],
    notes = [],
    docId,
  }: PdfToolbarProps,
) {
  return (
    <div className="flex items-center justify-between px-4 py-2 bg-surface-1 border-b border-border">
      <div className="flex items-center gap-4">
        {onToggleThumbnails && (
          <button
            onClick={onToggleThumbnails}
            className="px-2 py-1 text-sm bg-bg hover:bg-surface-1 border border-border rounded transition-colors"
            title={showThumbnails ? "Hide thumbnails" : "Show thumbnails"}>
            {showThumbnails ? "☰ Hide" : "☰ Thumbnails"}
          </button>
        )}
        {onToggleAnnotations && (
          <button
            onClick={onToggleAnnotations}
            className="px-2 py-1 text-sm bg-bg hover:bg-surface-1 border border-border rounded transition-colors"
            title={showAnnotations ? "Hide annotations" : "Show annotations"}>
            {showAnnotations ? "📝 Hide" : "📝 Annotations"}
          </button>
        )}
        {documentTitle && (
          <h1 className="text-sm font-medium text-text-1 truncate max-w-xs" title={documentTitle}>{documentTitle}</h1>
        )}
      </div>

      <div className="flex items-center gap-6">
        <PageControls currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
        <div className="w-px h-6 bg-border" />
        <AnnotationToolSelector currentTool={currentTool} onToolChange={onToolChange} />
        <div className="w-px h-6 bg-border" />
        <ZoomControls scale={scale} onScaleChange={onScaleChange} />
        <div className="w-px h-6 bg-border" />
        <RotateButton rotation={rotation} onRotationChange={onRotationChange} />
      </div>
      <div className="flex items-center gap-4">
        <ExportButton annotations={annotations} notes={notes} docId={docId} documentTitle={documentTitle} />
        {onBackToLibrary && (
          <button
            onClick={onBackToLibrary}
            className="flex items-center gap-2 px-4 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 transition-colors"
            title="Back to Library">
            <span className="i-bi-arrow-left w-3 h-3" />
            <span>Back to Library</span>
          </button>
        )}
      </div>
    </div>
  );
}
