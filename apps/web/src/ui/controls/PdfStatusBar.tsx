import { useMemo } from "react";

type PdfStatusBarProps = {
  documentTitle?: string;
  currentPage: number;
  totalPages: number;
  cursorPosition?: { x: number; y: number };
};

export function PdfStatusBar({ documentTitle, currentPage, totalPages, cursorPosition }: PdfStatusBarProps) {
  const formattedPosition = useMemo(() => {
    if (cursorPosition) {
      return (`(${Math.round(cursorPosition.x)}, ${Math.round(cursorPosition.y)})`);
    } else {
      return (null);
    }
  }, [cursorPosition]);

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-surface-1 border-t border-border text-xs text-text-2">
      <div className="flex items-center gap-4 min-w-0">
        {documentTitle && <span className="truncate max-w-xs" title={documentTitle}>{documentTitle}</span>}
      </div>

      <div className="flex items-center gap-6">
        <span>Page {currentPage} of {totalPages}</span>
      </div>

      <div className="flex items-center gap-4">
        {formattedPosition && <span className="text-text-2">Cursor: {formattedPosition}</span>}
      </div>
    </div>
  );
}
