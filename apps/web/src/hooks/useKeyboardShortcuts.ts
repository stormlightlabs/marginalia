/**
 * Keyboard shortcuts hook for annotations
 *
 * Handles:
 * - S: Switch to Select tool
 * - A: Switch to Area Note tool
 * - Escape: Cancel current operation
 * - Delete/Backspace: Delete selected annotation
 * - Cmd/Ctrl+Z: Undo (todo)
 * - Cmd/Ctrl+Shift+Z: Redo (todo)
 */

import { useEffect } from "react";
import type { AnnotationTool } from "../features/annotator/AnnotationToolSelector";
import { useAppStore, useAppStoreActions } from "./store";

export type ToolChangeFn = (tool: AnnotationTool) => void;

type KeyboardShortcutOpts = { onToolChange?: ToolChangeFn; onCancelOperation?: () => void; enabled?: boolean };

export function useKeyboardShortcuts({ onToolChange, onCancelOperation, enabled = true }: KeyboardShortcutOpts = {}) {
  const { deleteAnnotation, selectAnnotation } = useAppStoreActions();
  const selectedAnnotationId = useAppStore((state) => state.viewer.selectedAnnotationId);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;

      // Ignore shortcuts when typing in input fields, textareas, or contentEditable elements
      if (
        target.tagName === "INPUT"
        || target.tagName === "TEXTAREA"
        || target.isContentEditable
        || (target.getAttribute && target.getAttribute("contenteditable") === "true")
      ) {
        return;
      }

      if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        onToolChange?.("select");
        return;
      }

      if (e.key === "a" || e.key === "A") {
        e.preventDefault();
        onToolChange?.("area-note");
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        selectAnnotation(null);
        onCancelOperation?.();
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && selectedAnnotationId) {
        e.preventDefault();
        deleteAnnotation(selectedAnnotationId);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        // TODO: Implement undo
        console.log("Undo - not yet implemented");
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === "z" && e.shiftKey) {
        e.preventDefault();
        // TODO: Implement redo
        console.log("Redo - not yet implemented");
        return;
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled, onToolChange, onCancelOperation, deleteAnnotation, selectAnnotation, selectedAnnotationId]);
}
