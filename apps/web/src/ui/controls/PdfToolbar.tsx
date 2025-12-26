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
    <div className="flex items-center justify-between px-4 py-2.5 bg-surface-1 border-b border-border">
      <div className="flex items-center gap-3">
        {onBackToLibrary && (
          <button
            onClick={onBackToLibrary}
            className="flex items-center gap-2 px-3 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 transition-colors"
            title="Back to Library">
            <i className="i-bi-arrow-left w-4 h-4" />
          </button>
        )}
        {onToggleThumbnails && (
          <button
            onClick={onToggleThumbnails}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-surface-1 hover:bg-surface-2 border border-border rounded transition-colors"
            title={showThumbnails ? "Hide thumbnails" : "Show thumbnails"}>
            <i className="i-bi-layout-sidebar w-4 h-4" />
            <span className="hidden md:inline">Thumbnails</span>
          </button>
        )}
        {onToggleAnnotations && (
          <button
            onClick={onToggleAnnotations}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-surface-1 hover:bg-surface-2 border border-border rounded transition-colors"
            title={showAnnotations ? "Hide annotations sidebar" : "Show annotations sidebar"}>
            <i className="i-bi-card-list w-4 h-4" />
            <span className="hidden md:inline">Sidebar</span>
          </button>
        )}
        {
          /* {documentTitle && (
          <>
            <div className="w-px h-6 bg-border hidden md:block" />
            <h1 className="text-sm font-medium text-text-1 truncate max-w-xs hidden md:block" title={documentTitle}>
              {documentTitle}
            </h1>
          </>
        )} */
        }
      </div>

      <div className="flex items-center gap-4">
        <PageControls currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
        <div className="w-px h-6 bg-border hidden lg:block" />
        <div className="hidden lg:block">
          <AnnotationToolSelector currentTool={currentTool} onToolChange={onToolChange} />
        </div>
        <div className="w-px h-6 bg-border hidden lg:block" />
        <ZoomControls scale={scale} onScaleChange={onScaleChange} />
        <div className="w-px h-6 bg-border hidden lg:block" />
        <RotateButton rotation={rotation} onRotationChange={onRotationChange} />
      </div>
      <div className="flex items-center gap-2">
        <ExportButton annotations={annotations} notes={notes} docId={docId} documentTitle={documentTitle} />
      </div>
    </div>
  );
}
