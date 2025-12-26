/**
 * Web File System Access API utilities
 *
 * Provides helpers for opening files using the File System Access API
 * with fallback to traditional file input.
 */

interface FilePickerAcceptType {
  description?: string;
  accept: Record<string, string[]>;
}

interface OpenFilePickerOptions {
  multiple?: boolean;
  excludeAcceptAllOption?: boolean;
  types?: FilePickerAcceptType[];
  startIn?: "desktop" | "documents" | "downloads" | "music" | "pictures" | "videos";
}

declare global {
  interface Window {
    showOpenFilePicker?: (options?: OpenFilePickerOptions) => Promise<FileSystemFileHandle[]>;
  }
}

/**
 * Result of opening a file
 */
export interface OpenFileResult {
  /** File handle (if using File System Access API) */
  handle?: FileSystemFileHandle;
  /** File object (always available) */
  file: File;
  /** Opaque handle ID for serialization (if using File System Access API) */
  handleId?: string;
}

/**
 * Options for file picker
 */
export interface FilePickerOptions {
  /** Accepted file types (e.g., ['.pdf', '.epub']) */
  accept?: string[];
  /** Allow multiple file selection */
  multiple?: boolean;
  /** Start in directory (File System Access API only) */
  startIn?: "desktop" | "documents" | "downloads" | "music" | "pictures" | "videos";
}

/**
 * Check if File System Access API is supported
 */
export function isFileSystemAccessSupported(): boolean {
  return typeof window !== "undefined" && "showOpenFilePicker" in window;
}

/**
 * Open file using File System Access API (preferred)
 *
 * This API provides better UX and allows re-reading files without re-prompting.
 */
export async function openFileWithFSA(options: FilePickerOptions = {}): Promise<OpenFileResult[]> {
  if (!isFileSystemAccessSupported()) {
    throw new Error("File System Access API not supported");
  }

  const pickerOpts: OpenFilePickerOptions = { multiple: options.multiple ?? false, startIn: options.startIn };

  if (options.accept && options.accept.length > 0) {
    pickerOpts.types = [{
      description: "Documents",
      accept: {
        "application/pdf": options.accept.filter((ext) => ext === ".pdf"),
        "application/epub+zip": options.accept.filter((ext) => ext === ".epub"),
      },
    }];
  }

  if (!window.showOpenFilePicker) {
    throw new Error("File System Access API not available");
  }

  const handles = await window.showOpenFilePicker(pickerOpts);

  return Promise.all(handles.map(async (handle: FileSystemFileHandle) => {
    const file = await handle.getFile();
    return { handle, file, handleId: generateHandleId(handle) };
  }));
}

/**
 * Open file using traditional file input (fallback)
 *
 * This works everywhere but requires re-prompting to re-read files.
 */
export function openFileWithInput(options: FilePickerOptions = {}): Promise<OpenFileResult[]> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = options.multiple ?? false;

    if (options.accept && options.accept.length > 0) {
      input.accept = options.accept.join(",");
    }

    input.onchange = () => {
      if (!input.files || input.files.length === 0) {
        reject(new Error("No files selected"));
        return;
      }

      const results: OpenFileResult[] = Array.from(input.files).map((file) => ({ file }));

      resolve(results);
    };

    input.oncancel = () => {
      reject(new Error("File selection cancelled"));
    };

    input.click();
  });
}

/**
 * Open file with automatic fallback
 *
 * Uses File System Access API if available, falls back to file input.
 */
export async function openFile(options: FilePickerOptions = {}): Promise<OpenFileResult[]> {
  if (isFileSystemAccessSupported()) {
    try {
      return await openFileWithFSA(options);
    } catch (error) {
      // If user cancels or permission denied, fall through to input fallback
      if (error instanceof Error && (error.name === "AbortError" || error.name === "NotAllowedError")) {
        throw error;
      }
      // For other errors, try fallback
      console.warn("File System Access API failed, falling back to input:", error);
    }
  }

  return openFileWithInput(options);
}

/**
 * Generate a stable handle ID for a FileSystemFileHandle
 *
 * Note: This is a simplification. In production, you'd want to use
 * IndexedDB to store handles and generate IDs, as handles themselves
 * aren't directly serializable.
 */
function generateHandleId(handle: FileSystemFileHandle): string {
  // In a real implementation, this would:
  // 1. Store the handle in IndexedDB
  // 2. Return a UUID that maps to that IDB entry
  // For now, we use the file name as a placeholder
  return `handle-${handle.name}-${Date.now()}`;
}

/**
 * File handle storage for re-accessing files
 *
 * Stores FileSystemFileHandle objects in IndexedDB for later retrieval.
 */
export class FileHandleStore {
  private static DB_NAME = "marginalia-file-handles";
  private static STORE_NAME = "handles";
  private db: IDBDatabase | null = null;

  async initialize(): Promise<void> {
    if (typeof indexedDB === "undefined") {
      throw new Error("IndexedDB not supported");
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(FileHandleStore.DB_NAME, 1);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(FileHandleStore.STORE_NAME)) {
          db.createObjectStore(FileHandleStore.STORE_NAME);
        }
      };
    });
  }

  async storeHandle(handleId: string, handle: FileSystemFileHandle): Promise<void> {
    if (!this.db) throw new Error("Not initialized");

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction([FileHandleStore.STORE_NAME], "readwrite");
      const store = tx.objectStore(FileHandleStore.STORE_NAME);
      const request = store.put(handle, handleId);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getHandle(handleId: string): Promise<FileSystemFileHandle | null> {
    if (!this.db) throw new Error("Not initialized");

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction([FileHandleStore.STORE_NAME], "readonly");
      const store = tx.objectStore(FileHandleStore.STORE_NAME);
      const request = store.get(handleId);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async removeHandle(handleId: string): Promise<void> {
    if (!this.db) throw new Error("Not initialized");

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction([FileHandleStore.STORE_NAME], "readwrite");
      const store = tx.objectStore(FileHandleStore.STORE_NAME);
      const request = store.delete(handleId);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}
