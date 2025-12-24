import { beforeEach, describe, expect, it } from "vitest";
import { docId } from "../../src/domain";
import type { StoragePort, StorageRef } from "../../src/domain/ports";
import type { LibraryPort } from "../../src/domain/ports";
import { InMemoryLibrary } from "../../testing/adapters/in-memory-library";
import { InMemoryStorage } from "../../testing/adapters/in-memory-storage";

describe("StoragePort Contract", () => {
  let storage: StoragePort;

  beforeEach(() => {
    storage = new InMemoryStorage();
  });

  describe("writeBytes and readBytes", () => {
    it("should write and read bytes successfully", async () => {
      const testData = new Uint8Array([1, 2, 3, 4, 5]);
      const writeResult = await storage.writeBytes(testData, "test.pdf");

      expect(writeResult.ok).toBe(true);
      if (!writeResult.ok) return;

      const ref = writeResult.value;
      const readResult = await storage.readBytes(ref);

      expect(readResult.ok).toBe(true);
      if (!readResult.ok) return;

      expect(readResult.value).toEqual(testData);
    });

    it("should return error when reading non-existent ref", async () => {
      const result = await storage.readBytes("non-existent" as StorageRef);

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.error.type).toBe("not-found");
    });

    it("should handle empty bytes", async () => {
      const emptyData = new Uint8Array([]);
      const writeResult = await storage.writeBytes(emptyData);

      expect(writeResult.ok).toBe(true);
      if (!writeResult.ok) return;

      const readResult = await storage.readBytes(writeResult.value);
      expect(readResult.ok).toBe(true);
      if (!readResult.ok) return;

      expect(readResult.value).toEqual(emptyData);
    });

    it("should handle large byte arrays", async () => {
      const largeData = new Uint8Array(1024 * 1024);
      for (let i = 0; i < largeData.length; i++) {
        largeData[i] = i % 256;
      }

      const writeResult = await storage.writeBytes(largeData, "large.pdf");
      expect(writeResult.ok).toBe(true);
      if (!writeResult.ok) return;

      const readResult = await storage.readBytes(writeResult.value);
      expect(readResult.ok).toBe(true);
      if (!readResult.ok) return;

      expect(readResult.value).toEqual(largeData);
    });

    it("should preserve data integrity (immutability)", async () => {
      const originalData = new Uint8Array([1, 2, 3]);
      const writeResult = await storage.writeBytes(originalData);
      expect(writeResult.ok).toBe(true);
      if (!writeResult.ok) return;

      originalData[0] = 99;

      const readResult = await storage.readBytes(writeResult.value);
      expect(readResult.ok).toBe(true);
      if (!readResult.ok) return;

      expect(readResult.value[0]).toBe(1);
    });
  });

  describe("listRefs", () => {
    it("should list all storage refs", async () => {
      const listResult1 = await storage.listRefs();
      expect(listResult1.ok).toBe(true);
      if (!listResult1.ok) return;
      expect(listResult1.value).toHaveLength(0);

      await storage.writeBytes(new Uint8Array([1, 2, 3]), "file1.pdf");
      await storage.writeBytes(new Uint8Array([4, 5, 6]), "file2.pdf");

      const listResult2 = await storage.listRefs();
      expect(listResult2.ok).toBe(true);
      if (!listResult2.ok) return;
      expect(listResult2.value).toHaveLength(2);
    });
  });

  describe("deleteBytes", () => {
    it("should delete stored bytes", async () => {
      const writeResult = await storage.writeBytes(new Uint8Array([1, 2, 3]));
      expect(writeResult.ok).toBe(true);
      if (!writeResult.ok) return;

      const ref = writeResult.value;

      const readResult1 = await storage.readBytes(ref);
      expect(readResult1.ok).toBe(true);

      const deleteResult = await storage.deleteBytes(ref);
      expect(deleteResult.ok).toBe(true);

      const readResult2 = await storage.readBytes(ref);
      expect(readResult2.ok).toBe(false);
    });

    it("should return error when deleting non-existent ref", async () => {
      const result = await storage.deleteBytes("non-existent" as StorageRef);

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.error.type).toBe("not-found");
    });
  });

  describe("exists", () => {
    it("should check if ref exists", async () => {
      const writeResult = await storage.writeBytes(new Uint8Array([1, 2, 3]));
      expect(writeResult.ok).toBe(true);
      if (!writeResult.ok) return;

      const ref = writeResult.value;

      const existsResult1 = await storage.exists(ref);
      expect(existsResult1.ok).toBe(true);
      if (!existsResult1.ok) return;
      expect(existsResult1.value).toBe(true);

      const existsResult2 = await storage.exists("non-existent" as StorageRef);
      expect(existsResult2.ok).toBe(true);
      if (!existsResult2.ok) return;
      expect(existsResult2.value).toBe(false);
    });
  });
});

/**
 * Contract tests for LibraryPort
 * These tests should pass for any correct LibraryPort implementation
 */
describe("LibraryPort Contract", () => {
  let library: LibraryPort;

  beforeEach(() => {
    library = new InMemoryLibrary();
  });

  describe("addRecent and listRecent", () => {
    it("should add and list recent documents", async () => {
      const doc1Id = docId("doc-1");
      const addResult = await library.addRecent(doc1Id, { type: "url", url: "https://example.com/doc1.pdf" }, {
        title: "Document 1",
        authors: ["Author 1"],
        lastOpenedAt: "2025-01-15T10:00:00Z",
      });

      expect(addResult.ok).toBe(true);

      const listResult = await library.listRecent();
      expect(listResult.ok).toBe(true);
      if (!listResult.ok) return;

      expect(listResult.value).toHaveLength(1);
      expect(listResult.value[0].docId).toBe(doc1Id);
      expect(listResult.value[0].metadata.title).toBe("Document 1");
    });

    it("should sort by lastOpenedAt (most recent first)", async () => {
      await library.addRecent(docId("doc-1"), { type: "url", url: "https://example.com/doc1.pdf" }, {
        title: "Document 1",
        authors: [],
        lastOpenedAt: "2025-01-15T10:00:00Z",
      });

      await new Promise((resolve) => setTimeout(resolve, 10));

      await library.addRecent(docId("doc-2"), { type: "url", url: "https://example.com/doc2.pdf" }, {
        title: "Document 2",
        authors: [],
        lastOpenedAt: "2025-01-15T11:00:00Z",
      });

      const listResult = await library.listRecent();
      expect(listResult.ok).toBe(true);
      if (!listResult.ok) return;

      expect(listResult.value).toHaveLength(2);
      expect(listResult.value[0].docId).toBe(docId("doc-2"));
      expect(listResult.value[1].docId).toBe(docId("doc-1"));
    });

    it("should respect limit parameter", async () => {
      for (let i = 0; i < 5; i++) {
        await library.addRecent(docId(`doc-${i}`), { type: "url", url: `https://example.com/doc${i}.pdf` }, {
          title: `Document ${i}`,
          authors: [],
          lastOpenedAt: new Date().toISOString(),
        });
      }

      const listResult = await library.listRecent(3);
      expect(listResult.ok).toBe(true);
      if (!listResult.ok) return;

      expect(listResult.value).toHaveLength(3);
    });

    it("should update existing document when adding with same docId", async () => {
      const doc1Id = docId("doc-1");

      await library.addRecent(doc1Id, { type: "url", url: "https://example.com/doc1.pdf" }, {
        title: "Original Title",
        authors: [],
        lastOpenedAt: "2025-01-15T10:00:00Z",
      });

      await library.addRecent(doc1Id, { type: "url", url: "https://example.com/doc1-updated.pdf" }, {
        title: "Updated Title",
        authors: [],
        lastOpenedAt: "2025-01-15T11:00:00Z",
      });

      const listResult = await library.listRecent();
      expect(listResult.ok).toBe(true);
      if (!listResult.ok) return;

      expect(listResult.value).toHaveLength(1);
      expect(listResult.value[0].metadata.title).toBe("Updated Title");
    });
  });

  describe("getDocument", () => {
    it("should get document by ID", async () => {
      const doc1Id = docId("doc-1");
      await library.addRecent(doc1Id, { type: "url", url: "https://example.com/doc1.pdf" }, {
        title: "Document 1",
        authors: ["Author 1"],
        lastOpenedAt: "2025-01-15T10:00:00Z",
      });

      const getResult = await library.getDocument(doc1Id);
      expect(getResult.ok).toBe(true);
      if (!getResult.ok) return;

      expect(getResult.value.docId).toBe(doc1Id);
      expect(getResult.value.metadata.title).toBe("Document 1");
    });

    it("should return error for non-existent document", async () => {
      const result = await library.getDocument(docId("non-existent"));

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.error.type).toBe("not-found");
    });
  });

  describe("removeRecent", () => {
    it("should remove document from recent list", async () => {
      const doc1Id = docId("doc-1");
      await library.addRecent(doc1Id, { type: "url", url: "https://example.com/doc1.pdf" }, {
        title: "Document 1",
        authors: [],
        lastOpenedAt: "2025-01-15T10:00:00Z",
      });

      const removeResult = await library.removeRecent(doc1Id);
      expect(removeResult.ok).toBe(true);

      const getResult = await library.getDocument(doc1Id);
      expect(getResult.ok).toBe(false);
    });

    it("should return error when removing non-existent document", async () => {
      const result = await library.removeRecent(docId("non-existent"));

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.error.type).toBe("not-found");
    });
  });

  describe("clearRecent", () => {
    it("should clear all recent documents", async () => {
      await library.addRecent(docId("doc-1"), { type: "url", url: "https://example.com/doc1.pdf" }, {
        title: "Document 1",
        authors: [],
        lastOpenedAt: "2025-01-15T10:00:00Z",
      });
      await library.addRecent(docId("doc-2"), { type: "url", url: "https://example.com/doc2.pdf" }, {
        title: "Document 2",
        authors: [],
        lastOpenedAt: "2025-01-15T11:00:00Z",
      });

      const clearResult = await library.clearRecent();
      expect(clearResult.ok).toBe(true);

      const listResult = await library.listRecent();
      expect(listResult.ok).toBe(true);
      if (!listResult.ok) return;

      expect(listResult.value).toHaveLength(0);
    });
  });

  describe("search", () => {
    beforeEach(async () => {
      await library.addRecent(docId("doc-1"), { type: "url", url: "https://example.com/doc1.pdf" }, {
        title: "Introduction to Machine Learning",
        authors: ["John Smith"],
        lastOpenedAt: "2025-01-15T10:00:00Z",
        tags: ["AI", "ML"],
      });
      await library.addRecent(docId("doc-2"), { type: "url", url: "https://example.com/doc2.pdf" }, {
        title: "Deep Learning Fundamentals",
        authors: ["Jane Doe"],
        lastOpenedAt: "2025-01-15T11:00:00Z",
        tags: ["AI", "neural networks"],
      });
      await library.addRecent(docId("doc-3"), { type: "url", url: "https://example.com/doc3.pdf" }, {
        title: "Web Development Guide",
        authors: ["Bob Johnson"],
        lastOpenedAt: "2025-01-15T12:00:00Z",
      });
    });

    it("should search by title", async () => {
      const result = await library.search("learning");

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value).toHaveLength(2);
      expect(result.value.map((e) => e.docId)).toContain(docId("doc-1"));
      expect(result.value.map((e) => e.docId)).toContain(docId("doc-2"));
    });

    it("should search by author", async () => {
      const result = await library.search("jane");

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value).toHaveLength(1);
      expect(result.value[0].docId).toBe(docId("doc-2"));
    });

    it("should search by tag", async () => {
      const result = await library.search("AI");

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value).toHaveLength(2);
    });

    it("should be case-insensitive", async () => {
      const result = await library.search("MACHINE");

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value).toHaveLength(1);
      expect(result.value[0].docId).toBe(docId("doc-1"));
    });

    it("should return empty array for no matches", async () => {
      const result = await library.search("nonexistent");

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value).toHaveLength(0);
    });
  });
});
