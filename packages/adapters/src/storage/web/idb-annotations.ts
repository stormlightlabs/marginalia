import type { Annotation, AnnotationsPort, AnnotationsResult, DocId } from "marginalia-core";

const DB_NAME = "marginalia-annotations";
const DB_VERSION = 1;
const STORE_NAME = "annotations";

export class IDBAnnotations implements AnnotationsPort {
  private db: IDBDatabase | null = null;

  async initialize(): Promise<void> {
    if (typeof indexedDB === "undefined") {
      throw new Error("IndexedDB not supported in this environment");
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        reject(new Error(`Failed to open IndexedDB: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });

          store.createIndex("docId", "docId", { unique: false });
          store.createIndex("type", "type", { unique: false });
          store.createIndex("docId_page", ["docId", "page"], { unique: false });
          store.createIndex("createdAt", "createdAt", { unique: false });
        }
      };
    });
  }

  private ensureInitialized(): IDBDatabase {
    if (!this.db) {
      throw new Error("IDBAnnotations not initialized. Call initialize() first.");
    }
    return this.db;
  }

  async saveAnnotation(annotation: Annotation): Promise<AnnotationsResult<void>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put(annotation);

        request.onsuccess = () => {
          resolve({ ok: true, value: undefined });
        };

        request.onerror = () => {
          const errorMessage = request.error?.message || "Unknown error";
          if (errorMessage.includes("quota")) {
            resolve({
              ok: false,
              error: { type: "quota-exceeded", message: `Storage quota exceeded: ${errorMessage}` },
            });
          } else {
            resolve({
              ok: false,
              error: { type: "storage-error", message: `Failed to save annotation: ${errorMessage}` },
            });
          }
        };
      });
    } catch (error) {
      return {
        ok: false,
        error: {
          type: "unknown",
          message: `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async getAnnotations(docId: DocId): Promise<AnnotationsResult<Annotation[]>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index("docId");
        const request = index.getAll(docId);

        request.onsuccess = () => {
          resolve({ ok: true, value: request.result || [] });
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: { type: "storage-error", message: `Failed to get annotations: ${request.error?.message}` },
          });
        };
      });
    } catch (error) {
      return {
        ok: false,
        error: {
          type: "unknown",
          message: `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async getAnnotation(annotationId: string): Promise<AnnotationsResult<Annotation>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(annotationId);

        request.onsuccess = () => {
          if (request.result) {
            resolve({ ok: true, value: request.result });
          } else {
            resolve({ ok: false, error: { type: "not-found", message: `Annotation not found: ${annotationId}` } });
          }
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: { type: "storage-error", message: `Failed to get annotation: ${request.error?.message}` },
          });
        };
      });
    } catch (error) {
      return {
        ok: false,
        error: {
          type: "unknown",
          message: `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async deleteAnnotation(annotationId: string): Promise<AnnotationsResult<void>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const getRequest = store.get(annotationId);

        getRequest.onsuccess = () => {
          if (!getRequest.result) {
            resolve({ ok: false, error: { type: "not-found", message: `Annotation not found: ${annotationId}` } });
            return;
          }

          const deleteRequest = store.delete(annotationId);

          deleteRequest.onsuccess = () => {
            resolve({ ok: true, value: undefined });
          };

          deleteRequest.onerror = () => {
            resolve({
              ok: false,
              error: { type: "storage-error", message: `Failed to delete annotation: ${deleteRequest.error?.message}` },
            });
          };
        };

        getRequest.onerror = () => {
          resolve({
            ok: false,
            error: { type: "storage-error", message: `Failed to check annotation: ${getRequest.error?.message}` },
          });
        };
      });
    } catch (error) {
      return {
        ok: false,
        error: {
          type: "unknown",
          message: `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async deleteAnnotationsForDocument(docId: DocId): Promise<AnnotationsResult<void>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index("docId");
        const request = index.openCursor(docId);

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
          if (cursor) {
            cursor.delete();
            cursor.continue();
          } else {
            resolve({ ok: true, value: undefined });
          }
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: {
              type: "storage-error",
              message: `Failed to delete annotations for document: ${request.error?.message}`,
            },
          });
        };
      });
    } catch (error) {
      return {
        ok: false,
        error: {
          type: "unknown",
          message: `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async getAllAnnotations(): Promise<AnnotationsResult<Annotation[]>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          resolve({ ok: true, value: request.result || [] });
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: { type: "storage-error", message: `Failed to get all annotations: ${request.error?.message}` },
          });
        };
      });
    } catch (error) {
      return {
        ok: false,
        error: {
          type: "unknown",
          message: `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
