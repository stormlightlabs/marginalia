import {
  type Annotation,
  type AnyCommand,
  applyCommand,
  type AppState,
  type AppStore,
  type Note,
} from "marginalia-core";
import { createContext, useContext } from "react";
import { useStore } from "zustand";

export const AppStoreContext = createContext<AppStore | null>(null);

export function useAppStore<T>(selector: (state: AppState) => T): T {
  const store = useContext(AppStoreContext);
  if (!store) {
    throw new Error("useAppStore must be used within AppStoreProvider");
  }

  return useStore(store, selector);
}

export function useAppStoreActions() {
  const store = useContext(AppStoreContext);
  if (!store) {
    throw new Error("useAppStoreActions must be used within AppStoreProvider");
  }

  return {
    dispatch: (command: AnyCommand) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, command);
      store.setState(newState);
    },
    addAnnotation: (annotation: Annotation) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "annotations/addAnnotation",
        annotation,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    deleteAnnotation: (annotationId: string) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "annotations/removeAnnotation",
        annotationId,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    updateAnnotation: (annotationId: string, updates: Partial<Annotation>) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "annotations/updateAnnotation",
        annotationId,
        updates: { ...updates, updatedAt: new Date().toISOString() },
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    bulkUpdateAnnotations: (annotationIds: string[], updates: Partial<Annotation>) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "annotations/bulkUpdateAnnotations",
        annotationIds,
        updates: { ...updates, updatedAt: new Date().toISOString() },
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    bulkDeleteAnnotations: (annotationIds: string[]) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "annotations/bulkRemoveAnnotations",
        annotationIds,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    selectAnnotation: (annotationId: string | null) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "viewer/selectAnnotation",
        annotationId,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    toggleAnnotationSelection: (annotationId: string) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "viewer/toggleAnnotationSelection",
        annotationId,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    setAnnotationSelection: (annotationIds: Set<string>) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "viewer/setAnnotationSelection",
        annotationIds,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    clearAnnotationSelection: () => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "viewer/clearAnnotationSelection",
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    setSidebarPanel: (panel: "annotations" | "notes") => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "viewer/setSidebarPanel",
        panel,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    hoverAnnotation: (annotationId: string | null) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "viewer/hoverAnnotation",
        annotationId,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    addNote: (note: Note) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, { type: "notes/addNote", note, timestamp: new Date().toISOString() });
      store.setState(newState);
    },
    updateNote: (noteId: string, updates: Partial<Note>) => {
      const currentState = store.getState();
      const existingNote = currentState.notes.notes.get(noteId);
      const updatedFrontmatter = updates.frontmatter
        ? { ...existingNote?.frontmatter, ...updates.frontmatter, updated_at: new Date().toISOString() }
        : existingNote?.frontmatter
        ? { ...existingNote.frontmatter, updated_at: new Date().toISOString() }
        : undefined;

      const newState = applyCommand(currentState, {
        type: "notes/updateNote",
        noteId,
        updates: { ...updates, frontmatter: updatedFrontmatter },
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
    deleteNote: (noteId: string) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, {
        type: "notes/removeNote",
        noteId,
        timestamp: new Date().toISOString(),
      });
      store.setState(newState);
    },
  };
}
