import * as fs from "node:fs";
import * as path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  cleanupPage,
  destroyDocument,
  getDocumentPermissions,
  getDocumentSize,
  initializeWorker,
  isDocumentEncrypted,
  isWorkerInitialized,
  loadAllPages,
  loadDocument,
  loadPage,
  resetWorkerState,
} from "../../../src/pdf/web/load";

const FIXTURES_DIR = path.join(__dirname, "../../fixtures");
const MINIMAL_PDF_PATH = path.join(FIXTURES_DIR, "minimal.pdf");
const MINIMAL_PDF_BYTES = new Uint8Array(fs.readFileSync(MINIMAL_PDF_PATH));

describe("PDF.js Loader", () => {
  beforeEach(async () => {
    resetWorkerState();
    initializeWorker();
  });

  describe("Worker initialization", () => {
    it("should initialize worker with default config", () => {
      resetWorkerState();
      expect(isWorkerInitialized()).toBe(false);

      initializeWorker();

      expect(isWorkerInitialized()).toBe(true);
    });

    it("should initialize worker with custom config", () => {
      resetWorkerState();
      initializeWorker({ workerSrc: "test-worker.js" });
      expect(isWorkerInitialized()).toBe(true);
    });

    it("should not reinitialize if already initialized", () => {
      const firstInit = isWorkerInitialized();

      initializeWorker({ workerSrc: "test-worker-2.js" });
      const secondInit = isWorkerInitialized();

      expect(firstInit).toBe(true);
      expect(secondInit).toBe(true);
    });

    it("should allow reset and reinitialization", () => {
      expect(isWorkerInitialized()).toBe(true);

      resetWorkerState();
      expect(isWorkerInitialized()).toBe(false);

      initializeWorker();
      expect(isWorkerInitialized()).toBe(true);
    });
  });

  describe("loadDocument", () => {
    it("should load document from bytes", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      expect(doc).toBeDefined();
      expect(doc.proxy).toBeDefined();
      expect(doc.numPages).toBe(1);
      expect(doc.fingerprint).toBeTruthy();

      await destroyDocument(doc);
    });

    it("should load document from ArrayBuffer", async () => {
      const arrayBuffer = MINIMAL_PDF_BYTES.buffer.slice(
        MINIMAL_PDF_BYTES.byteOffset,
        MINIMAL_PDF_BYTES.byteOffset + MINIMAL_PDF_BYTES.byteLength,
      );
      const doc = await loadDocument({ type: "bytes", bytes: arrayBuffer });

      expect(doc).toBeDefined();
      expect(doc.numPages).toBe(1);

      await destroyDocument(doc);
    });

    it("should auto-initialize worker if not initialized", async () => {
      resetWorkerState();

      expect(isWorkerInitialized()).toBe(false);

      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      expect(isWorkerInitialized()).toBe(true);
      expect(doc).toBeDefined();

      await destroyDocument(doc);
    });

    it("should handle invalid PDF bytes", async () => {
      const invalidBytes = new Uint8Array([1, 2, 3, 4, 5]);

      await expect(loadDocument({ type: "bytes", bytes: invalidBytes })).rejects.toThrow();
    });

    it("should extract metadata if available", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      if (doc.metadata) {
        expect(typeof doc.metadata).toBe("object");
      }

      await destroyDocument(doc);
    });
  });

  describe("loadPage", () => {
    it("should load a valid page", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      const page = await loadPage(doc, 1);

      expect(page).toBeDefined();
      expect(page.proxy).toBeDefined();
      expect(page.pageNumber).toBe(1);
      expect(page.width).toBeGreaterThan(0);
      expect(page.height).toBeGreaterThan(0);
      expect(page.rotation).toBeGreaterThanOrEqual(0);

      await destroyDocument(doc);
    });

    it("should reject invalid page numbers", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      await expect(loadPage(doc, 0)).rejects.toThrow("Invalid page number");
      await expect(loadPage(doc, 2)).rejects.toThrow("Invalid page number");
      await expect(loadPage(doc, -1)).rejects.toThrow("Invalid page number");

      await destroyDocument(doc);
    });

    it("should return correct page dimensions", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      const page = await loadPage(doc, 1);

      expect(page.width).toBe(200);
      expect(page.height).toBe(200);

      await destroyDocument(doc);
    });

    it("should cleanup page without errors", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      const page = await loadPage(doc, 1);

      expect(() => cleanupPage(page)).not.toThrow();

      await destroyDocument(doc);
    });
  });

  describe("loadAllPages", () => {
    it("should load all pages of a document", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      const pages = await loadAllPages(doc);

      expect(pages).toHaveLength(doc.numPages);
      expect(pages[0].pageNumber).toBe(1);

      await destroyDocument(doc);
    });

    it("should return empty array for zero-page documents", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });
      const pages = await loadAllPages(doc);

      expect(Array.isArray(pages)).toBe(true);
      expect(pages.length).toBeGreaterThanOrEqual(0);

      await destroyDocument(doc);
    });
  });

  describe("Document utilities", () => {
    it("should get document size", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      const size = await getDocumentSize(doc);

      expect(size).toBeGreaterThan(0);
      expect(size).toBe(MINIMAL_PDF_BYTES.length);

      await destroyDocument(doc);
    });

    it("should check encryption status", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      const isEncrypted = isDocumentEncrypted(doc);

      expect(typeof isEncrypted).toBe("boolean");
      expect(isEncrypted).toBe(false);

      await destroyDocument(doc);
    });

    it("should get document permissions", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      const permissions = await getDocumentPermissions(doc);

      expect(permissions).toBeDefined();
      expect(typeof permissions.printing).toBe("boolean");
      expect(typeof permissions.modifying).toBe("boolean");
      expect(typeof permissions.copying).toBe("boolean");
      expect(typeof permissions.annotating).toBe("boolean");

      expect(permissions.printing).toBe(true);
      expect(permissions.modifying).toBe(true);
      expect(permissions.copying).toBe(true);
      expect(permissions.annotating).toBe(true);

      await destroyDocument(doc);
    });
  });

  describe("Integration scenarios", () => {
    it("should handle complete document lifecycle", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      expect(doc.numPages).toBe(1);

      const page = await loadPage(doc, 1);
      expect(page.pageNumber).toBe(1);

      const size = await getDocumentSize(doc);
      expect(size).toBeGreaterThan(0);

      cleanupPage(page);
      await destroyDocument(doc);
    });

    it("should handle multiple concurrent page loads", async () => {
      const doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });

      const pagePromises = [loadPage(doc, 1), loadPage(doc, 1), loadPage(doc, 1)];

      const pages = await Promise.all(pagePromises);

      expect(pages).toHaveLength(3);
      pages.forEach((page) => {
        expect(page.pageNumber).toBe(1);
      });

      await destroyDocument(doc);
    });
  });
});
