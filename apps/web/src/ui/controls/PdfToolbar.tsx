import { PageControls } from "./PageControls";
import { RotateButton } from "./Rotate";
import { ZoomControls } from "./ZoomControls";

type PdfToolbarProps = {
  currentPage: number;
  totalPages: number;
  scale: number;
  rotation: number;
  onPageChange: (page: number) => void;
  onScaleChange: (scale: number) => void;
  onRotationChange: (rotation: number) => void;
  documentTitle?: string;
  showThumbnails?: boolean;
  onToggleThumbnails?: () => void;
};

export function PdfToolbar(
  {
    currentPage,
    totalPages,
    scale,
    rotation,
    onPageChange,
    onScaleChange,
    onRotationChange,
    documentTitle,
    showThumbnails,
    onToggleThumbnails,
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
        {documentTitle && (
          <h1 className="text-sm font-medium text-text-1 truncate max-w-xs" title={documentTitle}>{documentTitle}</h1>
        )}
      </div>

      <div className="flex items-center gap-6">
        <PageControls currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />

        <div className="w-px h-6 bg-border" />

        <ZoomControls scale={scale} onScaleChange={onScaleChange} />

        <div className="w-px h-6 bg-border" />

        <RotateButton rotation={rotation} onRotationChange={onRotationChange} />
      </div>

      <div className="w-32" />
    </div>
  );
}
