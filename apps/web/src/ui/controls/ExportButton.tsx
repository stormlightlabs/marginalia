import { downloadBlob, exportAnnotationsAndNotes } from "marginalia-adapter";
import type { Annotation, DocId, Note } from "marginalia-core";
import { useCallback, useMemo, useState } from "react";

type ExportButtonProps = { annotations: Annotation[]; notes: Note[]; docId?: DocId; documentTitle?: string };

export function ExportButton({ annotations, notes, docId, documentTitle }: ExportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      const result = await exportAnnotationsAndNotes(annotations, notes, { docId, documentTitle });

      const filename = documentTitle
        ? `${documentTitle.replace(/[^a-z0-9_\-.]/gi, "_")}_annotations.zip`
        : "annotations.zip";

      downloadBlob(result.blob, filename);

      setIsOpen(false);
    } catch (error) {
      console.error("Export failed:", error);
      alert(`Export failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsExporting(false);
    }
  }, [annotations, docId, documentTitle, notes]);

  const hasData = useMemo(() => annotations.length > 0 || notes.length > 0, [annotations, notes]);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={!hasData}
        className={`h-9 flex items-center gap-2 px-3 text-sm border border-border rounded transition-colors ${
          hasData
            ? "bg-surface-1 text-text-1 hover:bg-surface-2"
            : "bg-surface-1 text-text-3 cursor-not-allowed opacity-50"
        }`}
        title={hasData ? "Export annotations and notes" : "No annotations to export"}>
        <i className="i-bi-download w-4 h-4" />
        <span className="hidden lg:inline whitespace-nowrap">Export</span>
        {!isExporting && <i className="i-bi-chevron-down w-4 h-4" />}
        {isExporting && <i className="i-bi-arrow-clockwise w-4 h-4 animate-spin" />}
      </button>

      {isOpen && hasData && (
        <>
          {/* Backdrop to close menu */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

          {/* Dropdown menu */}
          <div className="absolute right-0 mt-1 w-64 bg-surface-1 border border-border rounded-lg shadow-lg z-50 overflow-hidden">
            <div className="py-1">
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="w-full text-left px-4 py-2 text-sm text-text-1 hover:bg-surface-2 transition-colors flex items-start gap-3">
                <i className="i-bi-file-earmark-zip w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium">Export All</div>
                  <div className="text-xs text-text-3 mt-0.5">Notes + Annotations as ZIP</div>
                </div>
              </button>

              <div className="border-t border-border my-1" />

              <div className="px-4 py-2 text-xs text-text-3">
                <div className="flex justify-between mb-1">
                  <span>Annotations:</span>
                  <span className="font-medium text-text-2">
                    {docId ? annotations.filter((a) => "docId" in a && a.docId === docId).length : annotations.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Notes:</span>
                  <span className="font-medium text-text-2">{notes.length}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
