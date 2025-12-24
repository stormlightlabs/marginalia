/**
 * React context and hooks for the global application store
 */

import { type Annotation, type AnyCommand, applyCommand, type AppState, type AppStore, type Note } from "pdfstorm-core";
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
    addNote: (note: Note) => {
      const currentState = store.getState();
      const newState = applyCommand(currentState, { type: "notes/addNote", note, timestamp: new Date().toISOString() });
      store.setState(newState);
    },
  };
}
