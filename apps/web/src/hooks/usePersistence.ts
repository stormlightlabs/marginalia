import { IDBAnnotations } from "marginalia-adapter";
import type { Annotation, AnyCommand, AppStore, DocId } from "marginalia-core";
import { useEffect, useRef } from "react";

const SAVE_DEBOUNCE_MS = 500;

/**
 * Hook that initializes persistence and subscribes to store changes
 */
export function usePersistence(store: AppStore, _currentDocId: DocId | null) {
  const idbAnnotations = useRef<IDBAnnotations | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitializedRef = useRef(false);

  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    const idb = new IDBAnnotations();
    idbAnnotations.current = idb;

    idb.initialize().then(async () => {
      const result = await idb.getAllAnnotations();
      if (result.ok && result.value.length > 0) {
        const state = store.getState();
        const annotations = new Map(state.annotations.annotations);
        const byDocument = new Map(state.annotations.byDocument);
        const byPage = new Map(state.annotations.byPage);

        for (const annotation of result.value) {
          annotations.set(annotation.id, annotation);

          const docAnnotations = new Set(byDocument.get(annotation.docId) || []);
          docAnnotations.add(annotation.id);
          byDocument.set(annotation.docId, docAnnotations);

          if ("page" in annotation && typeof annotation.page === "number") {
            const pageKey = `${annotation.docId}:${annotation.page}`;
            const pageAnnotations = new Set(byPage.get(pageKey) || []);
            pageAnnotations.add(annotation.id);
            byPage.set(pageKey, pageAnnotations);
          }
        }

        store.setState({ ...state, annotations: { annotations, byDocument, byPage } });
      }
    }).catch((error) => {
      console.error("Failed to initialize IDBAnnotations:", error);
    });

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      idb.close();
    };
  }, [store]);

  useEffect(() => {
    const unsubscribe = store.subscribe((state, prevState) => {
      const idb = idbAnnotations.current;
      if (!idb) return;

      if (state.annotations.annotations !== prevState.annotations.annotations) {
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
        }

        saveTimeoutRef.current = setTimeout(() => {
          const currentAnnotations = state.annotations.annotations;
          const previousAnnotations = prevState.annotations.annotations;

          for (const [id, annotation] of currentAnnotations.entries()) {
            const prevAnnotation = previousAnnotations.get(id);
            if (!prevAnnotation || prevAnnotation !== annotation) {
              idb.saveAnnotation(annotation).catch((error) => {
                console.error("Failed to save annotation:", error);
              });
            }
          }

          for (const [id] of previousAnnotations.entries()) {
            if (!currentAnnotations.has(id)) {
              idb.deleteAnnotation(id).catch((error) => {
                console.error("Failed to delete annotation:", error);
              });
            }
          }
        }, SAVE_DEBOUNCE_MS);
      }
    });

    return () => {
      unsubscribe();
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [store]);
}

/**
 * Hook that enhances store actions with persistence
 */
export function usePersistedActions(store: AppStore) {
  const idbAnnotations = useRef<IDBAnnotations | null>(null);

  useEffect(() => {
    const idb = new IDBAnnotations();
    idbAnnotations.current = idb;

    idb.initialize().catch((error) => {
      console.error("Failed to initialize IDBAnnotations:", error);
    });

    return () => {
      idb.close();
    };
  }, []);

  return {
    addAnnotation: async (annotation: Annotation) => {
      const currentState = store.getState();
      const command: AnyCommand = {
        type: "annotations/addAnnotation",
        annotation,
        timestamp: new Date().toISOString(),
      };

      const { applyCommand } = await import("marginalia-core");
      const newState = applyCommand(currentState, command);
      store.setState(newState);

      const idb = idbAnnotations.current;
      if (idb) {
        await idb.saveAnnotation(annotation);
      }
    },

    deleteAnnotation: async (annotationId: string) => {
      const currentState = store.getState();
      const command: AnyCommand = {
        type: "annotations/removeAnnotation",
        annotationId,
        timestamp: new Date().toISOString(),
      };

      const { applyCommand } = await import("marginalia-core");
      const newState = applyCommand(currentState, command);
      store.setState(newState);

      const idb = idbAnnotations.current;
      if (idb) {
        await idb.deleteAnnotation(annotationId);
      }
    },

    updateAnnotation: async (annotationId: string, updates: Partial<Annotation>) => {
      const currentState = store.getState();
      const command: AnyCommand = {
        type: "annotations/updateAnnotation",
        annotationId,
        updates: { ...updates, updatedAt: new Date().toISOString() },
        timestamp: new Date().toISOString(),
      };

      const { applyCommand } = await import("marginalia-core");
      const newState = applyCommand(currentState, command);
      store.setState(newState);

      const idb = idbAnnotations.current;
      if (idb) {
        const annotation = newState.annotations.annotations.get(annotationId);
        if (annotation) {
          await idb.saveAnnotation(annotation);
        }
      }
    },
  };
}
