/**
 * Port interfaces for storage and library functionality
 *
 * These ports define the contract between the core domain and adapters.
 * Adapters implement these ports for different platforms (web, desktop).
 */

import type { DocId, DocumentMetadata, DocumentSource } from "../domain";

/**
 * Storage reference for reading/writing document bytes
 *
 * This is an opaque identifier that the adapter resolves to actual storage.
 * Examples:
 * - Web: OPFS file path, IndexedDB key, or File System Access handle
 * - Desktop: Tauri file path
 */
export type StorageRef = string & { readonly __brand: "StorageRef" };

export function storageRef(s: string): StorageRef {
  return s as StorageRef;
}

/**
 * Result type for storage operations
 */
export type StorageResult<T> = { ok: true; value: T } | { ok: false; error: StorageError };

/**
 * Storage error types
 */
export type StorageError =
  | { type: "not-found"; message: string }
  | { type: "permission-denied"; message: string }
  | { type: "quota-exceeded"; message: string }
  | { type: "io-error"; message: string }
  | { type: "unknown"; message: string };

/**
 * StoragePort: Low-level byte storage operations
 *
 * Implementations:
 * - Web: OPFS-backed blob store
 * - Desktop: Tauri file system operations
 */
export interface StoragePort {
  /**
   * Read document bytes from storage
   */
  readBytes(ref: StorageRef): Promise<StorageResult<Uint8Array>>;

  /**
   * Write document bytes to storage
   * Returns a StorageRef for future reads
   */
  writeBytes(bytes: Uint8Array, name?: string): Promise<StorageResult<StorageRef>>;

  /**
   * List all storage references
   */
  listRefs(): Promise<StorageResult<StorageRef[]>>;

  /**
   * Delete a document from storage
   */
  deleteBytes(ref: StorageRef): Promise<StorageResult<void>>;

  /**
   * Check if a storage reference exists
   */
  exists(ref: StorageRef): Promise<StorageResult<boolean>>;
}

/**
 * Recent document entry in library index
 */
export interface RecentEntry {
  /** Document ID */
  docId: DocId;
  /** Document source (for reopening) */
  source: DocumentSource;
  /** Document metadata */
  metadata: DocumentMetadata;
  /** Last opened timestamp (ISO 8601) */
  lastOpenedAt: string;
}

/**
 * Result type for library operations
 */
export type LibraryResult<T> = { ok: true; value: T } | { ok: false; error: LibraryError };

/**
 * Library error types
 */
export type LibraryError = { type: "not-found"; message: string } | { type: "duplicate-entry"; message: string } | {
  type: "index-error";
  message: string;
} | { type: "unknown"; message: string };

/**
 * LibraryPort: Document metadata index operations
 *
 * Implementations:
 * - Web: IndexedDB-backed index
 * - Desktop: SQLite or file-based index
 */
export interface LibraryPort {
  /**
   * Add or update a document in the recent list
   * Updates lastOpenedAt timestamp automatically
   */
  addRecent(docId: DocId, source: DocumentSource, metadata: DocumentMetadata): Promise<LibraryResult<void>>;

  /**
   * Get recent documents list (sorted by lastOpenedAt, most recent first)
   */
  listRecent(limit?: number): Promise<LibraryResult<RecentEntry[]>>;

  /**
   * Get a specific document by ID
   */
  getDocument(docId: DocId): Promise<LibraryResult<RecentEntry>>;

  /**
   * Remove a document from the recent list
   */
  removeRecent(docId: DocId): Promise<LibraryResult<void>>;

  /**
   * Clear all recent documents
   */
  clearRecent(): Promise<LibraryResult<void>>;

  /**
   * Search documents by title or metadata
   */
  search(query: string): Promise<LibraryResult<RecentEntry[]>>;
}
