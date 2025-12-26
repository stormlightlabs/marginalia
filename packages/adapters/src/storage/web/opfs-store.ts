/**
 * OPFS (Origin Private File System) implementation of StoragePort
 *
 * Provides persistent, efficient file storage in the browser using the
 * File System Access API's origin-private file system.
 */

import type { StoragePort, StorageRef, StorageResult } from "marginalia-core";
import { storageRef } from "marginalia-core";

const OPFS_ROOT_DIR = "marginalia-documents";

declare global {
  interface FileSystemDirectoryHandle {
    values(): AsyncIterableIterator<FileSystemHandle>;
  }
}

/**
 * OPFS-backed storage adapter for web platform
 */
export class OPFSStorage implements StoragePort {
  private rootDirHandle: FileSystemDirectoryHandle | null = null;

  /**
   * Initialize OPFS storage (call before using)
   */
  async initialize(): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) {
      throw new Error("OPFS not supported in this environment");
    }

    const opfsRoot = await navigator.storage.getDirectory();
    this.rootDirHandle = await opfsRoot.getDirectoryHandle(OPFS_ROOT_DIR, { create: true });
  }

  private ensureInitialized(): FileSystemDirectoryHandle {
    if (!this.rootDirHandle) {
      throw new Error("OPFSStorage not initialized. Call initialize() first.");
    }
    return this.rootDirHandle;
  }

  async readBytes(ref: StorageRef): Promise<StorageResult<Uint8Array>> {
    try {
      const root = this.ensureInitialized();
      const fileHandle = await root.getFileHandle(ref);
      const file = await fileHandle.getFile();
      const arrayBuffer = await file.arrayBuffer();
      return { ok: true, value: new Uint8Array(arrayBuffer) };
    } catch (error) {
      if (error instanceof Error && error.name === "NotFoundError") {
        return { ok: false, error: { type: "not-found", message: `File not found: ${ref}` } };
      }
      return {
        ok: false,
        error: {
          type: "io-error",
          message: `Failed to read file: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async writeBytes(bytes: Uint8Array, name?: string): Promise<StorageResult<StorageRef>> {
    try {
      const root = this.ensureInitialized();
      const fileName = name || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const ref = storageRef(fileName);

      const fileHandle = await root.getFileHandle(ref, { create: true });
      const writable = await fileHandle.createWritable();
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      await writable.write(buffer as ArrayBuffer);
      await writable.close();

      return { ok: true, value: ref };
    } catch (error) {
      if (error instanceof Error && error.name === "QuotaExceededError") {
        return { ok: false, error: { type: "quota-exceeded", message: "Storage quota exceeded" } };
      }
      return {
        ok: false,
        error: {
          type: "io-error",
          message: `Failed to write file: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async listRefs(): Promise<StorageResult<StorageRef[]>> {
    try {
      const root = this.ensureInitialized();
      const refs: StorageRef[] = [];

      for await (const entry of root.values()) {
        if (entry.kind === "file") {
          refs.push(storageRef(entry.name));
        }
      }

      return { ok: true, value: refs };
    } catch (error) {
      return {
        ok: false,
        error: {
          type: "io-error",
          message: `Failed to list files: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async deleteBytes(ref: StorageRef): Promise<StorageResult<void>> {
    try {
      const root = this.ensureInitialized();
      await root.removeEntry(ref);
      return { ok: true, value: undefined };
    } catch (error) {
      if (error instanceof Error && error.name === "NotFoundError") {
        return { ok: false, error: { type: "not-found", message: `File not found: ${ref}` } };
      }
      return {
        ok: false,
        error: {
          type: "io-error",
          message: `Failed to delete file: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  async exists(ref: StorageRef): Promise<StorageResult<boolean>> {
    try {
      const root = this.ensureInitialized();
      await root.getFileHandle(ref);
      return { ok: true, value: true };
    } catch (error) {
      if (error instanceof Error && error.name === "NotFoundError") {
        return { ok: true, value: false };
      }
      return {
        ok: false,
        error: {
          type: "io-error",
          message: `Failed to check file existence: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }
}
