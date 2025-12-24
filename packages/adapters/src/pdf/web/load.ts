/**
 * PDF.js document and page loading with worker setup
 *
 * Milestone C: PDF Engine - PDF.js Rendering + Coordinate Correctness
 */

import * as pdfjsLib from "pdfjs-dist";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

function isTestEnvironment(): boolean {
  return typeof process !== "undefined" && process.env?.VITEST === "true";
}

function shouldDisableWorker(): boolean {
  if (isTestEnvironment()) {
    return true;
  }

  if (typeof (globalThis as Record<string, unknown>).window === "undefined") {
    return true;
  }

  return typeof (globalThis as Record<string, unknown>).Worker === "undefined";
}

/**
 * PDF document source types
 */
export type PdfSource = { type: "url"; url: string } | { type: "file"; file: File } | {
  type: "bytes";
  bytes: Uint8Array | ArrayBuffer;
};

/**
 * PDF document handle with metadata
 */
export interface PdfDocumentHandle {
  /** PDF.js document proxy */
  proxy: PDFDocumentProxy;
  /** Number of pages */
  numPages: number;
  /** Document fingerprint (for caching) */
  fingerprint: string;
  /** Document metadata (if available) */
  metadata?: {
    title?: string;
    author?: string;
    subject?: string;
    keywords?: string;
    creator?: string;
    producer?: string;
    creationDate?: string;
    modificationDate?: string;
  };
}

/**
 * PDF page handle with dimensions
 */
export interface PdfPageHandle {
  /** PDF.js page proxy */
  proxy: PDFPageProxy;
  /** Page number (1-indexed) */
  pageNumber: number;
  /** Page width in PDF points */
  width: number;
  /** Page height in PDF points */
  height: number;
  /** Page rotation in degrees (0, 90, 180, 270) */
  rotation: number;
}

/**
 * Worker configuration
 */
export interface WorkerConfig {
  /** Path to the worker script */
  workerSrc?: string;
}

/**
 * Global worker setup state
 */
let workerInitialized = false;
const originalWorkerSrc = pdfjsLib.GlobalWorkerOptions.workerSrc;

/**
 * Initializes the PDF.js worker
 *
 * This should be called once at application startup.
 * In a browser environment, the worker source should point to the worker file from pdfjs-dist.
 * In test/Node environments with legacy build, worker is handled automatically.
 */
export function initializeWorker(config?: WorkerConfig): void {
  if (workerInitialized) {
    return;
  }

  if (config?.workerSrc !== undefined) {
    if (shouldDisableWorker()) {
      workerInitialized = true;
      return;
    }

    pdfjsLib.GlobalWorkerOptions.workerSrc = config.workerSrc;
    workerInitialized = true;
    return;
  }

  const isTestEnv = isTestEnvironment();

  if (isTestEnv) {
    workerInitialized = true;
    return;
  }

  const workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

  pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
  workerInitialized = true;
}

/**
 * Checks if the worker has been initialized
 */
export function isWorkerInitialized(): boolean {
  return workerInitialized;
}

/**
 * Resets worker initialization state (useful for testing)
 */
export function resetWorkerState(options?: { preserveWorkerSrc?: boolean }): void {
  workerInitialized = false;

  if (options?.preserveWorkerSrc) {
    return;
  }

  if (typeof originalWorkerSrc === "undefined") {
    (pdfjsLib.GlobalWorkerOptions as any).workerSrc = undefined;
    return;
  }

  pdfjsLib.GlobalWorkerOptions.workerSrc = originalWorkerSrc;
}

/**
 * Loads a PDF document from various sources
 *
 * @param source - Document source (URL, File, or bytes)
 * @returns Promise resolving to a document handle
 *
 * @example
 * ```ts
 * // From URL
 * const doc = await loadDocument({ type: 'url', url: '/path/to/doc.pdf' });
 *
 * // From File
 * const doc = await loadDocument({ type: 'file', file: fileFromInput });
 *
 * // From bytes
 * const doc = await loadDocument({ type: 'bytes', bytes: pdfBytes });
 * ```
 */
export async function loadDocument(source: PdfSource): Promise<PdfDocumentHandle> {
  if (!workerInitialized) {
    initializeWorker();
  }

  let loadingTask: ReturnType<typeof pdfjsLib.getDocument>;

  switch (source.type) {
    case "url":
      loadingTask = pdfjsLib.getDocument({ url: source.url });
      break;

    case "file": {
      const arrayBuffer = await source.file.arrayBuffer();
      loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      break;
    }

    case "bytes": {
      const bytes = source.bytes instanceof ArrayBuffer ? new Uint8Array(source.bytes) : source.bytes;
      const data = isTestEnvironment() ? bytes.slice() : bytes;
      loadingTask = pdfjsLib.getDocument({ data });
      break;
    }
  }

  const proxy = await loadingTask.promise;

  let metadata: PdfDocumentHandle["metadata"] | undefined;
  try {
    const metadataObj = await proxy.getMetadata();
    if (metadataObj.info) {
      const info = metadataObj.info as Record<string, any>;
      metadata = {
        title: info.Title,
        author: info.Author,
        subject: info.Subject,
        keywords: info.Keywords,
        creator: info.Creator,
        producer: info.Producer,
        creationDate: info.CreationDate,
        modificationDate: info.ModDate,
      };
    }
  } catch (error) {
    console.warn("Failed to extract PDF metadata:", error);
  }

  return {
    proxy,
    numPages: proxy.numPages,
    fingerprint: proxy.fingerprints[0] || proxy.fingerprints[1] || "",
    metadata,
  };
}

/**
 * Loads a specific page from a PDF document
 *
 * @param document - Document handle from loadDocument
 * @param pageNumber - Page number (1-indexed)
 * @returns Promise resolving to a page handle
 *
 * @example
 * ```ts
 * const doc = await loadDocument({ type: 'url', url: '/doc.pdf' });
 * const page = await loadPage(doc, 1);
 * ```
 */
export async function loadPage(document: PdfDocumentHandle, pageNumber: number): Promise<PdfPageHandle> {
  if (pageNumber < 1 || pageNumber > document.numPages) {
    throw new Error(`Invalid page number: ${pageNumber} (document has ${document.numPages} pages)`);
  }

  const proxy = await document.proxy.getPage(pageNumber);
  const viewport = proxy.getViewport({ scale: 1.0 });

  return { proxy, pageNumber, width: viewport.width, height: viewport.height, rotation: proxy.rotate };
}

/**
 * Destroys a PDF document and frees resources
 *
 * Important: Always call this when done with a document to prevent memory leaks
 *
 * @param document - Document handle to destroy
 */
export async function destroyDocument(document: PdfDocumentHandle): Promise<void> {
  await document.proxy.destroy();
}

/**
 * Cleans up a page handle
 *
 * Note: Individual pages don't need explicit cleanup in PDF.js; this is for API consistency
 *
 * @param page - Page handle to cleanup
 */
export function cleanupPage(page: PdfPageHandle): void {
  page.proxy.cleanup();
}

/**
 * Gets the byte size of a PDF document
 *
 * @param document - Document handle
 * @returns Byte size of the PDF
 */
export async function getDocumentSize(document: PdfDocumentHandle): Promise<number> {
  const data = await document.proxy.getData();
  return data.length;
}

/**
 * Checks if a document is encrypted
 *
 * @param document - Document handle
 * @returns True if the document is encrypted
 */
export function isDocumentEncrypted(document: PdfDocumentHandle): boolean {
  const proxyWithInternal = document.proxy;
  return proxyWithInternal._pdfInfo?.encrypted || false;
}

/**
 * Gets document permissions
 *
 * @param document - Document handle
 * @returns Permissions object
 */
export async function getDocumentPermissions(
  document: PdfDocumentHandle,
): Promise<{ printing: boolean; modifying: boolean; copying: boolean; annotating: boolean }> {
  const permissions = await document.proxy.getPermissions();

  return {
    printing: !permissions || permissions.includes(pdfjsLib.PermissionFlag.PRINT),
    modifying: !permissions || permissions.includes(pdfjsLib.PermissionFlag.MODIFY_CONTENTS),
    copying: !permissions || permissions.includes(pdfjsLib.PermissionFlag.COPY),
    annotating: !permissions || permissions.includes(pdfjsLib.PermissionFlag.MODIFY_ANNOTATIONS),
  };
}

/**
 * Loads all pages of a document
 *
 * Note: Use with caution for large documents as this loads all pages into memory
 *
 * @param document - Document handle
 * @returns Promise resolving to array of page handles
 */
export async function loadAllPages(document: PdfDocumentHandle): Promise<PdfPageHandle[]> {
  const pages: PdfPageHandle[] = [];

  for (let i = 1; i <= document.numPages; i++) {
    const page = await loadPage(document, i);
    pages.push(page);
  }

  return pages;
}
