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
    <div className="flex items-center justify-between px-4 h-14 bg-surface-1 border-b border-border z-30 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        {onBackToLibrary && (
          <button
            onClick={onBackToLibrary}
            className="h-9 w-9 flex items-center justify-center bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 transition-colors shrink-0"
            title="Back to Library">
            <i className="i-bi-arrow-left w-4 h-4" />
          </button>
        )}
        {onToggleThumbnails && (
          <button
            onClick={onToggleThumbnails}
            className="h-9 flex items-center gap-2 px-3 text-sm bg-surface-1 hover:bg-surface-2 border border-border rounded transition-colors shrink-0"
            title={showThumbnails ? "Hide thumbnails" : "Show thumbnails"}>
            <i className="i-bi-layout-sidebar w-4 h-4" />
            <span className="hidden xl:inline">{showThumbnails ? "Hide" : "Thumbnails"}</span>
          </button>
        )}
        {onToggleAnnotations && (
          <button
            onClick={onToggleAnnotations}
            className="h-9 flex items-center gap-2 px-3 text-sm bg-surface-1 hover:bg-surface-2 border border-border rounded transition-colors shrink-0"
            title={showAnnotations ? "Hide annotations sidebar" : "Show annotations sidebar"}>
            <i className="i-bi-card-list w-4 h-4" />
            <span className="hidden xl:inline">Sidebar</span>
          </button>
        )}
        {documentTitle && (
          <div className="hidden lg:flex items-center gap-3 min-w-0 ml-1">
            <div className="w-px h-6 bg-border shrink-0" />
            <h1 className="text-sm font-medium text-text-1 truncate max-w-50 xl:max-w-xs" title={documentTitle}>
              {documentTitle}
            </h1>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 lg:gap-4 shrink-0 mx-2">
        <PageControls currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
        <div className="w-px h-6 bg-border hidden md:block" />
        <div className="hidden md:block">
          <AnnotationToolSelector currentTool={currentTool} onToolChange={onToolChange} />
        </div>
        <div className="w-px h-6 bg-border hidden lg:block" />
        <div className="hidden sm:block">
          <ZoomControls scale={scale} onScaleChange={onScaleChange} />
        </div>
        <div className="w-px h-6 bg-border hidden xl:block" />
        <div className="hidden xl:block">
          <RotateButton rotation={rotation} onRotationChange={onRotationChange} />
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <ExportButton annotations={annotations} notes={notes} docId={docId} documentTitle={documentTitle} />
      </div>
    </div>
  );
}
