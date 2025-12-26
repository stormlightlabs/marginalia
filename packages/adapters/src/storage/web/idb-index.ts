/**
 * IndexedDB implementation of LibraryPort
 *
 * Provides document metadata indexing and search capabilities using IndexedDB.
 */

import type { DocId, DocumentMetadata, DocumentSource, LibraryPort, LibraryResult, RecentEntry } from "marginalia-core";

const DB_NAME = "marginalia-library";
const DB_VERSION = 1;
const STORE_NAME = "recent-documents";

/**
 * IndexedDB-backed library adapter for web platform
 */
export class IDBLibrary implements LibraryPort {
  private db: IDBDatabase | null = null;

  /**
   * Initialize IndexedDB (call before using)
   */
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
          const store = db.createObjectStore(STORE_NAME, { keyPath: "docId" });

          store.createIndex("lastOpenedAt", "lastOpenedAt", { unique: false });

          store.createIndex("title", "metadata.title", { unique: false });
        }
      };
    });
  }

  private ensureInitialized(): IDBDatabase {
    if (!this.db) {
      throw new Error("IDBLibrary not initialized. Call initialize() first.");
    }
    return this.db;
  }

  async addRecent(docId: DocId, source: DocumentSource, metadata: DocumentMetadata): Promise<LibraryResult<void>> {
    try {
      const db = this.ensureInitialized();
      const entry: RecentEntry = { docId, source, metadata, lastOpenedAt: new Date().toISOString() };

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put(entry);

        request.onsuccess = () => {
          resolve({ ok: true, value: undefined });
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: { type: "index-error", message: `Failed to add document: ${request.error?.message}` },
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

  async listRecent(limit?: number): Promise<LibraryResult<RecentEntry[]>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index("lastOpenedAt");
        const request = index.openCursor(null, "prev");
        const entries: RecentEntry[] = [];

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
          if (cursor && (!limit || entries.length < limit)) {
            entries.push(cursor.value);
            cursor.continue();
          } else {
            resolve({ ok: true, value: entries });
          }
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: { type: "index-error", message: `Failed to list documents: ${request.error?.message}` },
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

  async getDocument(docId: DocId): Promise<LibraryResult<RecentEntry>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(docId);

        request.onsuccess = () => {
          if (request.result) {
            resolve({ ok: true, value: request.result });
          } else {
            resolve({ ok: false, error: { type: "not-found", message: `Document not found: ${docId}` } });
          }
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: { type: "index-error", message: `Failed to get document: ${request.error?.message}` },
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

  async removeRecent(docId: DocId): Promise<LibraryResult<void>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const getRequest = store.get(docId);

        getRequest.onsuccess = () => {
          if (!getRequest.result) {
            resolve({ ok: false, error: { type: "not-found", message: `Document not found: ${docId}` } });
            return;
          }

          const deleteRequest = store.delete(docId);

          deleteRequest.onsuccess = () => {
            resolve({ ok: true, value: undefined });
          };

          deleteRequest.onerror = () => {
            resolve({
              ok: false,
              error: { type: "index-error", message: `Failed to remove document: ${deleteRequest.error?.message}` },
            });
          };
        };

        getRequest.onerror = () => {
          resolve({
            ok: false,
            error: { type: "index-error", message: `Failed to check document: ${getRequest.error?.message}` },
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

  async clearRecent(): Promise<LibraryResult<void>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.clear();

        request.onsuccess = () => {
          resolve({ ok: true, value: undefined });
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: { type: "index-error", message: `Failed to clear documents: ${request.error?.message}` },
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

  async search(query: string): Promise<LibraryResult<RecentEntry[]>> {
    try {
      const db = this.ensureInitialized();
      const lowerQuery = query.toLowerCase();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          const allEntries: RecentEntry[] = request.result || [];

          const results = allEntries.filter((entry) => {
            const titleMatch = entry.metadata.title.toLowerCase().includes(lowerQuery);
            const authorMatch = entry.metadata.authors.some((author: string) =>
              author.toLowerCase().includes(lowerQuery)
            );
            const tagMatch = entry.metadata.tags?.some((tag: string) => tag.toLowerCase().includes(lowerQuery))
              ?? false;
            return titleMatch || authorMatch || tagMatch;
          });

          resolve({ ok: true, value: results });
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: { type: "index-error", message: `Failed to search documents: ${request.error?.message}` },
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

  /**
   * Close the database connection (cleanup)
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
