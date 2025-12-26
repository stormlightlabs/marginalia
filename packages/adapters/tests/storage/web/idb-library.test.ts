import { docId } from "marginalia-core";
import type { DocumentMetadata, DocumentSource } from "marginalia-core";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { IDBLibrary } from "../../../src/storage/web/idb-index";

describe("IDBLibrary", () => {
  let library: IDBLibrary;

  beforeEach(async () => {
    library = new IDBLibrary();
    await library.initialize();
  });

  afterEach(async () => {
    await library.clearRecent();
    library.close();
  });

  const createTestMetadata = (title: string): DocumentMetadata => ({
    title,
    authors: ["Test Author"],
    lastOpenedAt: new Date().toISOString(),
    pageCount: 10,
    fileSize: 1024,
    tags: ["test"],
  });

  const createTestSource = (): DocumentSource => ({
    type: "bytes",
    bytes: new Uint8Array([1, 2, 3]),
    name: "test.pdf",
  });

  test("addRecent adds a document to the library", async () => {
    const id = docId("test-doc-1");
    const metadata = createTestMetadata("Test Document");
    const source = createTestSource();

    const result = await library.addRecent(id, source, metadata);
    expect(result.ok).toBe(true);

    const getResult = await library.getDocument(id);
    expect(getResult.ok).toBe(true);
    if (getResult.ok) {
      expect(getResult.value.docId).toBe(id);
      expect(getResult.value.metadata.title).toBe("Test Document");
    }
  });

  test("addRecent updates lastOpenedAt when adding same document", async () => {
    const id = docId("test-doc-2");
    const metadata = createTestMetadata("Test Document");
    const source = createTestSource();

    await library.addRecent(id, source, metadata);
    const firstGet = await library.getDocument(id);

    // Wait a bit to ensure timestamp is different
    await new Promise((resolve) => setTimeout(resolve, 10));

    await library.addRecent(id, source, metadata);
    const secondGet = await library.getDocument(id);

    expect(firstGet.ok && secondGet.ok).toBe(true);
    if (firstGet.ok && secondGet.ok) {
      expect(secondGet.value.lastOpenedAt).not.toBe(firstGet.value.lastOpenedAt);
    }
  });

  test("listRecent returns documents sorted by lastOpenedAt", async () => {
    const docs = [{ id: docId("doc-1"), title: "Document 1" }, { id: docId("doc-2"), title: "Document 2" }, {
      id: docId("doc-3"),
      title: "Document 3",
    }];

    for (const doc of docs) {
      await library.addRecent(doc.id, createTestSource(), createTestMetadata(doc.title));
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    const result = await library.listRecent();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBeGreaterThanOrEqual(3);
      expect(result.value[0].docId).toBe(docs[2].id);
    }
  });

  test("listRecent respects limit parameter", async () => {
    const docs = [{ id: docId("doc-1"), title: "Document 1" }, { id: docId("doc-2"), title: "Document 2" }, {
      id: docId("doc-3"),
      title: "Document 3",
    }];

    for (const doc of docs) {
      await library.addRecent(doc.id, createTestSource(), createTestMetadata(doc.title));
    }

    const result = await library.listRecent(2);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBeLessThanOrEqual(2);
    }
  });

  test("getDocument returns not-found error for non-existent document", async () => {
    const result = await library.getDocument(docId("non-existent"));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe("not-found");
    }
  });

  test("removeRecent removes a document from the library", async () => {
    const id = docId("test-doc-remove");
    await library.addRecent(id, createTestSource(), createTestMetadata("Test Document"));

    const removeResult = await library.removeRecent(id);
    expect(removeResult.ok).toBe(true);

    const getResult = await library.getDocument(id);
    expect(getResult.ok).toBe(false);
  });

  test("removeRecent returns not-found error for non-existent document", async () => {
    const result = await library.removeRecent(docId("non-existent"));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe("not-found");
    }
  });

  test("clearRecent removes all documents", async () => {
    const docs = [{ id: docId("doc-1"), title: "Document 1" }, { id: docId("doc-2"), title: "Document 2" }];

    for (const doc of docs) {
      await library.addRecent(doc.id, createTestSource(), createTestMetadata(doc.title));
    }

    const clearResult = await library.clearRecent();
    expect(clearResult.ok).toBe(true);

    const listResult = await library.listRecent();
    expect(listResult.ok).toBe(true);
    if (listResult.ok) {
      expect(listResult.value.length).toBe(0);
    }
  });

  test("search finds documents by title", async () => {
    const docs = [{ id: docId("doc-1"), title: "JavaScript Guide" }, { id: docId("doc-2"), title: "Python Tutorial" }, {
      id: docId("doc-3"),
      title: "JavaScript Reference",
    }];

    for (const doc of docs) {
      await library.addRecent(doc.id, createTestSource(), createTestMetadata(doc.title));
    }

    const result = await library.search("javascript");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBe(2);
      expect(result.value.every((entry) => entry.metadata.title.toLowerCase().includes("javascript"))).toBe(true);
    }
  });

  test("search finds documents by author", async () => {
    const metadata1 = createTestMetadata("Document 1");
    metadata1.authors = ["John Doe"];

    const metadata2 = createTestMetadata("Document 2");
    metadata2.authors = ["Jane Smith"];

    const metadata3 = createTestMetadata("Document 3");
    metadata3.authors = ["John Smith"];

    await library.addRecent(docId("doc-1"), createTestSource(), metadata1);
    await library.addRecent(docId("doc-2"), createTestSource(), metadata2);
    await library.addRecent(docId("doc-3"), createTestSource(), metadata3);

    const result = await library.search("john");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBe(2);
    }
  });

  test("search finds documents by tags", async () => {
    const metadata1 = createTestMetadata("Document 1");
    metadata1.tags = ["programming", "javascript"];

    const metadata2 = createTestMetadata("Document 2");
    metadata2.tags = ["design", "ui"];

    const metadata3 = createTestMetadata("Document 3");
    metadata3.tags = ["programming", "python"];

    await library.addRecent(docId("doc-1"), createTestSource(), metadata1);
    await library.addRecent(docId("doc-2"), createTestSource(), metadata2);
    await library.addRecent(docId("doc-3"), createTestSource(), metadata3);

    const result = await library.search("programming");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBe(2);
    }
  });

  test("search is case-insensitive", async () => {
    await library.addRecent(docId("doc-1"), createTestSource(), createTestMetadata("JavaScript Guide"));

    const result1 = await library.search("JAVASCRIPT");
    const result2 = await library.search("javascript");
    const result3 = await library.search("JavaScript");

    expect(result1.ok && result2.ok && result3.ok).toBe(true);
    if (result1.ok && result2.ok && result3.ok) {
      expect(result1.value.length).toBe(1);
      expect(result2.value.length).toBe(1);
      expect(result3.value.length).toBe(1);
    }
  });
});
