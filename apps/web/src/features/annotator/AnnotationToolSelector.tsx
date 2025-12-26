export type AnnotationTool = "select" | "area-note";

type AnnotationToolSelectorProps = { currentTool: AnnotationTool; onToolChange: (tool: AnnotationTool) => void };

export function AnnotationToolSelector({ currentTool, onToolChange }: AnnotationToolSelectorProps) {
  return (
    <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-lg p-0.5">
      <button
        onClick={() => onToolChange("select")}
        className={`h-8 flex items-center gap-2 px-3 rounded transition-colors text-sm ${
          currentTool === "select" ? "bg-primary text-white" : "text-text-1 hover:bg-surface-1"
        }`}
        title="Text Selection (S)">
        <i className="i-bi-cursor-text w-4 h-4" />
        <span className="hidden sm:inline">Select</span>
      </button>
      <button
        onClick={() => onToolChange("area-note")}
        className={`h-8 flex items-center gap-2 px-3 rounded transition-colors text-sm ${
          currentTool === "area-note" ? "bg-primary text-white" : "text-text-1 hover:bg-surface-1"
        }`}
        title="Area Note (A)">
        <i className="i-bi-bounding-box w-4 h-4" />
        <span className="hidden sm:inline">Area Note</span>
      </button>
    </div>
  );
}
