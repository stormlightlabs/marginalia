import type { DocId, Note, NoteId, NotesPort, NotesResult } from "marginalia-core";

const DEFAULT_DB_NAME = "marginalia-notes";
const DB_VERSION = 1;
const STORE_NAME = "notes";

export class IDBNotes implements NotesPort {
  private db: IDBDatabase | null = null;

  async initialize(): Promise<void> {
    if (typeof indexedDB === "undefined") {
      throw new Error("IndexedDB not supported in this environment");
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DEFAULT_DB_NAME, DB_VERSION);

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
          const store = db.createObjectStore(STORE_NAME, { keyPath: "frontmatter.id" });

          store.createIndex("docId", "frontmatter.anchors", { unique: false, multiEntry: true });
          store.createIndex("tags", "frontmatter.tags", { unique: false, multiEntry: true });
          store.createIndex("created_at", "frontmatter.created_at", { unique: false });
          store.createIndex("updated_at", "frontmatter.updated_at", { unique: false });
        }
      };
    });
  }

  private ensureInitialized(): IDBDatabase {
    if (!this.db) {
      throw new Error("IDBNotes not initialized. Call initialize() first.");
    }
    return this.db;
  }

  async saveNote(note: Note): Promise<NotesResult<void>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put(note);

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
            resolve({ ok: false, error: { type: "storage-error", message: `Failed to save note: ${errorMessage}` } });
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

  async getNotes(docId: DocId): Promise<NotesResult<Note[]>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          const allNotes = request.result || [];
          const filtered = allNotes.filter((note: Note) =>
            note.frontmatter.anchors.some((anchor) => anchor.docId === docId)
          );
          resolve({ ok: true, value: filtered });
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: {
              type: "storage-error",
              message: `Failed to get notes: ${request.error?.message || "Unknown error"}`,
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

  async getNote(noteId: NoteId): Promise<NotesResult<Note>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(noteId);

        request.onsuccess = () => {
          if (request.result) {
            resolve({ ok: true, value: request.result });
          } else {
            resolve({ ok: false, error: { type: "not-found", message: `Note not found: ${noteId}` } });
          }
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: {
              type: "storage-error",
              message: `Failed to get note: ${request.error?.message || "Unknown error"}`,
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

  async deleteNote(noteId: NoteId): Promise<NotesResult<void>> {
    try {
      const db = this.ensureInitialized();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(noteId);

        request.onsuccess = () => {
          resolve({ ok: true, value: undefined });
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: {
              type: "storage-error",
              message: `Failed to delete note: ${request.error?.message || "Unknown error"}`,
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

  async getAllNotes(): Promise<NotesResult<Note[]>> {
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
            error: {
              type: "storage-error",
              message: `Failed to get all notes: ${request.error?.message || "Unknown error"}`,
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

  async searchNotes(query: string): Promise<NotesResult<Note[]>> {
    try {
      const db = this.ensureInitialized();
      const lowerQuery = query.toLowerCase();

      return new Promise((resolve) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          const allNotes = request.result || [];
          const filtered = allNotes.filter((note: Note) => {
            const titleMatch = note.frontmatter.title?.toLowerCase().includes(lowerQuery) || false;
            const bodyMatch = note.body.toLowerCase().includes(lowerQuery);
            const tagMatch = note.frontmatter.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery)) || false;
            return titleMatch || bodyMatch || tagMatch;
          });
          resolve({ ok: true, value: filtered });
        };

        request.onerror = () => {
          resolve({
            ok: false,
            error: {
              type: "storage-error",
              message: `Failed to search notes: ${request.error?.message || "Unknown error"}`,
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

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
