import { IDBAnnotations } from "marginalia-adapter";
import { docId } from "marginalia-core";
import type { AreaNoteAnnotation, HighlightAnnotation } from "marginalia-core";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

describe("IDBAnnotations", () => {
  let storage: IDBAnnotations;

  beforeEach(async () => {
    storage = new IDBAnnotations();
    await storage.initialize();
  });

  afterEach(async () => {
    const result = await storage.getAllAnnotations();
    if (result.ok) {
      for (const annotation of result.value) {
        await storage.deleteAnnotation(annotation.id);
      }
    }
    storage.close();
  });

  const createTestHighlight = (id: string, page: number): HighlightAnnotation => ({
    id,
    type: "highlight",
    docId: docId("test-doc"),
    page,
    rects: [{ x1: 10, y1: 10, x2: 100, y2: 30 }],
    color: "#fff59d",
    quotedText: "Test highlighted text",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const createTestAreaNote = (id: string, page: number): AreaNoteAnnotation => ({
    id,
    type: "area-note",
    docId: docId("test-doc"),
    page,
    rect: { x1: 50, y1: 50, x2: 150, y2: 100 },
    noteId: "note-" + id,
    color: "#ffcc80",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  test("saveAnnotation saves a highlight annotation", async () => {
    const annotation = createTestHighlight("ann-1", 0);

    const saveResult = await storage.saveAnnotation(annotation);
    expect(saveResult.ok).toBe(true);

    const getResult = await storage.getAnnotation(annotation.id);
    expect(getResult.ok).toBe(true);
    if (getResult.ok) {
      expect(getResult.value.id).toBe(annotation.id);
      expect(getResult.value.type).toBe("highlight");
      expect(getResult.value.docId).toBe(annotation.docId);
    }
  });

  test("saveAnnotation saves an area note annotation", async () => {
    const annotation = createTestAreaNote("ann-2", 1);

    const saveResult = await storage.saveAnnotation(annotation);
    expect(saveResult.ok).toBe(true);

    const getResult = await storage.getAnnotation(annotation.id);
    expect(getResult.ok).toBe(true);
    if (getResult.ok) {
      expect(getResult.value.id).toBe(annotation.id);
      expect(getResult.value.type).toBe("area-note");
    }
  });

  test("saveAnnotation updates existing annotation", async () => {
    const annotation = createTestHighlight("ann-3", 0);
    await storage.saveAnnotation(annotation);

    const updatedAnnotation = { ...annotation, color: "#a7ffeb", quotedText: "Updated text" };
    const updateResult = await storage.saveAnnotation(updatedAnnotation);
    expect(updateResult.ok).toBe(true);

    const getResult = await storage.getAnnotation(annotation.id);
    expect(getResult.ok).toBe(true);
    if (getResult.ok && getResult.value.type === "highlight") {
      expect(getResult.value.color).toBe("#a7ffeb");
      expect(getResult.value.quotedText).toBe("Updated text");
    }
  });

  test("getAnnotation returns not-found for non-existent annotation", async () => {
    const result = await storage.getAnnotation("non-existent");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe("not-found");
    }
  });

  test("getAnnotations returns all annotations for a document", async () => {
    const testDocId = docId("test-doc");
    const ann1 = createTestHighlight("ann-4", 0);
    const ann2 = createTestHighlight("ann-5", 1);
    const ann3 = createTestAreaNote("ann-6", 0);

    await storage.saveAnnotation(ann1);
    await storage.saveAnnotation(ann2);
    await storage.saveAnnotation(ann3);

    const result = await storage.getAnnotations(testDocId);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBe(3);
      expect(result.value.map((a) => a.id).sort()).toEqual(["ann-4", "ann-5", "ann-6"].sort());
    }
  });

  test("getAnnotations returns empty array for document with no annotations", async () => {
    const result = await storage.getAnnotations(docId("empty-doc"));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBe(0);
    }
  });

  test("deleteAnnotation removes an annotation", async () => {
    const annotation = createTestHighlight("ann-7", 0);
    await storage.saveAnnotation(annotation);

    const deleteResult = await storage.deleteAnnotation(annotation.id);
    expect(deleteResult.ok).toBe(true);

    const getResult = await storage.getAnnotation(annotation.id);
    expect(getResult.ok).toBe(false);
    if (!getResult.ok) {
      expect(getResult.error.type).toBe("not-found");
    }
  });

  test("deleteAnnotation returns not-found for non-existent annotation", async () => {
    const result = await storage.deleteAnnotation("non-existent");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe("not-found");
    }
  });

  test("deleteAnnotationsForDocument removes all annotations for a document", async () => {
    const testDocId = docId("test-doc");
    const otherDocId = docId("other-doc");

    await storage.saveAnnotation(createTestHighlight("ann-8", 0));
    await storage.saveAnnotation(createTestHighlight("ann-9", 1));
    await storage.saveAnnotation({ ...createTestHighlight("ann-10", 0), docId: otherDocId });

    const deleteResult = await storage.deleteAnnotationsForDocument(testDocId);
    expect(deleteResult.ok).toBe(true);

    const testDocResult = await storage.getAnnotations(testDocId);
    expect(testDocResult.ok).toBe(true);
    if (testDocResult.ok) {
      expect(testDocResult.value.length).toBe(0);
    }

    const otherDocResult = await storage.getAnnotations(otherDocId);
    expect(otherDocResult.ok).toBe(true);
    if (otherDocResult.ok) {
      expect(otherDocResult.value.length).toBe(1);
    }
  });

  test("getAllAnnotations returns all annotations across documents", async () => {
    const doc1 = docId("doc-1");
    const doc2 = docId("doc-2");

    await storage.saveAnnotation({ ...createTestHighlight("ann-11", 0), docId: doc1 });
    await storage.saveAnnotation({ ...createTestHighlight("ann-12", 1), docId: doc1 });
    await storage.saveAnnotation({ ...createTestAreaNote("ann-13", 0), docId: doc2 });

    const result = await storage.getAllAnnotations();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBe(3);
      const docIds = result.value.map((a) => a.docId);
      expect(docIds.filter((id) => id === doc1).length).toBe(2);
      expect(docIds.filter((id) => id === doc2).length).toBe(1);
    }
  });

  test("annotations persist across close/reopen", async () => {
    const annotation = createTestHighlight("ann-14", 0);
    await storage.saveAnnotation(annotation);
    storage.close();

    const newStorage = new IDBAnnotations();
    await newStorage.initialize();

    const result = await newStorage.getAnnotation(annotation.id);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.id).toBe(annotation.id);
      expect(result.value.type).toBe("highlight");
    }

    await newStorage.deleteAnnotation(annotation.id);
    newStorage.close();
  });

  test("saveAnnotation handles quadPoints in highlight annotation", async () => {
    const annotation: HighlightAnnotation = {
      id: "ann-15",
      type: "highlight",
      docId: docId("test-doc"),
      page: 0,
      quadPoints: [[{ x: 10, y: 10 }, { x: 100, y: 10 }, { x: 100, y: 30 }, { x: 10, y: 30 }]],
      rects: [{ x1: 10, y1: 10, x2: 100, y2: 30 }],
      color: "#fff59d",
      quotedText: "Test text",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await storage.saveAnnotation(annotation);

    const result = await storage.getAnnotation(annotation.id);
    expect(result.ok).toBe(true);
    if (result.ok && result.value.type === "highlight") {
      expect(result.value.quadPoints).toBeDefined();
      expect(result.value.quadPoints?.length).toBe(1);
      expect(result.value.quadPoints?.[0].length).toBe(4);
    }
  });
});
