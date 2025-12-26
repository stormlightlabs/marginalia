import { markdown } from "@codemirror/lang-markdown";
import CodeMirror from "@uiw/react-codemirror";
import type { Note } from "marginalia-core";
import { useState } from "react";
import { MarkdownPreview } from "./MarkdownPreview";

type NoteEditorProps = {
  note: Note;
  onSave: (updates: { title?: string; body: string }) => void;
  onCancel?: () => void;
};

type ViewMode = "edit" | "preview" | "split";

export function NoteEditor({ note, onSave, onCancel }: NoteEditorProps) {
  const [title, setTitle] = useState(note.frontmatter.title || "");
  const [body, setBody] = useState(note.body);
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [hasChanges, setHasChanges] = useState(false);

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    setHasChanges(true);
  };

  const handleBodyChange = (newBody: string) => {
    setBody(newBody);
    setHasChanges(true);
  };

  const handleSave = () => {
    onSave({ title: title.trim() || undefined, body });
    setHasChanges(false);
  };

  const handleCancel = () => {
    if (hasChanges) {
      const confirmed = window.confirm("You have unsaved changes. Are you sure you want to cancel?");
      if (!confirmed) return;
    }
    setTitle(note.frontmatter.title || "");
    setBody(note.body);
    setHasChanges(false);
    onCancel?.();
  };

  return (
    <div className="flex flex-col h-full bg-surface-1">
      {/* Header with title and controls */}
      <div className="border-b border-border p-4">
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Note title (optional)"
          className="w-full px-3 py-2 mb-3 text-lg font-semibold bg-surface-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-primary" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* View mode selector */}
            <div className="flex items-center gap-1 p-1 bg-surface-2 rounded">
              <button
                onClick={() => setViewMode("edit")}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  viewMode === "edit" ? "bg-primary text-white" : "text-text-2 hover:text-text-1"
                }`}
                title="Edit mode">
                Edit
              </button>
              <button
                onClick={() => setViewMode("split")}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  viewMode === "split" ? "bg-primary text-white" : "text-text-2 hover:text-text-1"
                }`}
                title="Split view">
                Split
              </button>
              <button
                onClick={() => setViewMode("preview")}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  viewMode === "preview" ? "bg-primary text-white" : "text-text-2 hover:text-text-1"
                }`}
                title="Preview mode">
                Preview
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onCancel && (
              <button
                onClick={handleCancel}
                className="px-4 py-2 text-sm text-text-2 hover:text-text-1 hover:bg-surface-2 rounded transition-colors">
                Cancel
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={!hasChanges}
              className={`px-4 py-2 text-sm font-medium rounded transition-colors ${
                hasChanges ? "bg-primary text-white hover:bg-primary/90" : "bg-surface-3 text-text-3 cursor-not-allowed"
              }`}>
              Save {hasChanges && "*"}
            </button>
          </div>
        </div>
      </div>

      {/* Editor content */}
      <div className="flex-1 overflow-hidden">
        {viewMode === "edit" && (
          <div className="h-full overflow-auto">
            <CodeMirror
              value={body}
              height="100%"
              extensions={[markdown()]}
              onChange={handleBodyChange}
              theme="dark"
              basicSetup={{
                lineNumbers: true,
                highlightActiveLineGutter: true,
                highlightSpecialChars: true,
                foldGutter: true,
                drawSelection: true,
                dropCursor: true,
                allowMultipleSelections: true,
                indentOnInput: true,
                syntaxHighlighting: true,
                bracketMatching: true,
                closeBrackets: true,
                autocompletion: true,
                rectangularSelection: true,
                crosshairCursor: true,
                highlightActiveLine: true,
                highlightSelectionMatches: true,
                closeBracketsKeymap: true,
                searchKeymap: true,
                foldKeymap: true,
                completionKeymap: true,
                lintKeymap: true,
              }} />
          </div>
        )}

        {viewMode === "preview" && (
          <div className="h-full overflow-auto p-6">
            {title && <h1 className="text-2xl font-bold mb-4 text-text-1">{title}</h1>}
            <MarkdownPreview content={body} />
          </div>
        )}

        {viewMode === "split" && (
          <div className="grid grid-cols-2 h-full divide-x divide-border">
            <div className="overflow-auto">
              <CodeMirror
                value={body}
                height="100%"
                extensions={[markdown()]}
                onChange={handleBodyChange}
                theme="dark"
                basicSetup={{
                  lineNumbers: true,
                  highlightActiveLineGutter: true,
                  highlightSpecialChars: true,
                  foldGutter: true,
                  drawSelection: true,
                  dropCursor: true,
                  allowMultipleSelections: true,
                  indentOnInput: true,
                  syntaxHighlighting: true,
                  bracketMatching: true,
                  closeBrackets: true,
                  autocompletion: true,
                  rectangularSelection: true,
                  crosshairCursor: true,
                  highlightActiveLine: true,
                  highlightSelectionMatches: true,
                  closeBracketsKeymap: true,
                  searchKeymap: true,
                  foldKeymap: true,
                  completionKeymap: true,
                  lintKeymap: true,
                }} />
            </div>
            <div className="overflow-auto p-6">
              {title && <h1 className="text-2xl font-bold mb-4 text-text-1">{title}</h1>}
              <MarkdownPreview content={body} />
            </div>
          </div>
        )}
      </div>

      {/* Footer with metadata */}
      <div className="border-t border-border px-4 py-2 text-xs text-text-3">
        <div className="flex items-center justify-between">
          <div>Created: {new Date(note.frontmatter.created_at).toLocaleString()}</div>
          <div>Updated: {new Date(note.frontmatter.updated_at).toLocaleString()}</div>
        </div>
      </div>
    </div>
  );
}
