import { IDBLibrary, OPFSStorage } from "marginalia-adapter";
import type { DocId, DocumentMetadata, DocumentSource, RecentEntry } from "marginalia-core";
import { docId, storageRef } from "marginalia-core";
import { useEffect, useState } from "react";

// TODO: move this to core
/**
 * Generate a deterministic document ID based on the source
 *
 * This ensures the same document always gets the same ID, preventing duplicates
 */
async function generateDocId(source: DocumentSource): Promise<DocId> {
  switch (source.type) {
    case "web-handle": {
      return docId(`wh-${source.handleId}`);
    }
    case "bytes": {
      const hashBuffer = await crypto.subtle.digest("SHA-256", source.bytes.slice(0, 1024 * 1024));
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
      return docId(`bytes-${hashHex}`);
    }
    case "url": {
      return docId(`url-${await hashString(source.url)}`);
    }
    case "tauri-path": {
      return docId(`tp-${await hashString(source.path)}`);
    }
    case "recent-ref": {
      return docId(source.docId);
    }
    default: {
      return docId(crypto.randomUUID());
    }
  }
}

/**
 * Hash a string using SHA-256
 */
async function hashString(str: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

let libraryInstance: IDBLibrary | null = null;
let storageInstance: OPFSStorage | null = null;

async function getLibrary(): Promise<IDBLibrary> {
  if (!libraryInstance) {
    libraryInstance = new IDBLibrary();
    await libraryInstance.initialize();
  }
  return libraryInstance;
}

async function getStorage(): Promise<OPFSStorage> {
  if (!storageInstance) {
    storageInstance = new OPFSStorage();
    await storageInstance.initialize();
  }
  return storageInstance;
}

export function useLibrary() {
  const [recentEntries, setRecentEntries] = useState<RecentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    loadRecent();
  }, []);

  const loadRecent = async () => {
    try {
      setLoading(true);
      setError(null);
      const library = await getLibrary();
      const result = await library.listRecent(20);

      if (result.ok) {
        setRecentEntries(result.value);
      } else {
        setError(new Error(result.error.message));
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setLoading(false);
    }
  };

  const addRecent = async (source: DocumentSource, metadata: DocumentMetadata, id?: DocId) => {
    try {
      const library = await getLibrary();
      const documentId = id || await generateDocId(source);
      const result = await library.addRecent(documentId, source, metadata);

      if (result.ok) {
        await loadRecent();
      } else {
        setError(new Error(result.error.message));
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  };

  const removeRecent = async (id: DocId) => {
    try {
      const library = await getLibrary();
      const result = await library.removeRecent(id);

      if (result.ok) {
        await loadRecent();
      } else {
        setError(new Error(result.error.message));
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  };

  const clearRecent = async () => {
    try {
      const library = await getLibrary();
      const result = await library.clearRecent();

      if (result.ok) {
        await loadRecent();
      } else {
        setError(new Error(result.error.message));
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  };

  const copyToLibrary = async (file: File): Promise<string | null> => {
    try {
      const storage = await getStorage();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = await storage.writeBytes(bytes, file.name);

      if (result.ok) {
        return result.value;
      } else {
        setError(new Error(result.error.message));
        return null;
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      return null;
    }
  };

  const readFromStorage = async (ref: string): Promise<Uint8Array | null> => {
    try {
      const storage = await getStorage();
      const result = await storage.readBytes(storageRef(ref));

      if (result.ok) {
        return result.value;
      } else {
        setError(new Error(result.error.message));
        return null;
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      return null;
    }
  };

  return {
    recentEntries,
    loading,
    error,
    addRecent,
    removeRecent,
    clearRecent,
    loadRecent,
    copyToLibrary,
    readFromStorage,
  };
}
