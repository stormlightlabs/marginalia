import { describe, expect, it } from "vitest";
import type { Document } from "../../src/domain";
import { createNote } from "../../src/markdown";
import {
  createAppStore,
  createInitialState,
  createStoreFromSerialized,
  deserializeState,
  serializeState,
  serializeStore,
} from "../../src/store/state";

const expectEmptyState = (state: ReturnType<typeof createInitialState>) => {
  expect(state.library.documents.size).toBe(0);
  expect(state.viewer.currentDocId).toBe(null);
  expect(state.viewer.currentPage).toBe(0);
  expect(state.viewer.zoom).toBe(1.0);
  expect(state.viewer.rotation).toBe(0);
  expect(state.viewer.sidebarOpen).toBe(true);
  expect(state.annotations.annotations.size).toBe(0);
  expect(state.notes.notes.size).toBe(0);
  expect(state.jobs.jobs.size).toBe(0);
};

describe("state", () => {
  describe("createInitialState", () => {
    it("should create valid initial state", () => {
      const state = createInitialState();

      expectEmptyState(state);
    });
  });

  describe("createAppStore", () => {
    it("should provide a zustand store seeded with initial state", () => {
      const store = createAppStore();
      expectEmptyState(store.getState());

      store.setState((prev) => ({ viewer: { ...prev.viewer, currentDocId: "doc-99", currentPage: 3 } }));

      expect(store.getState().viewer.currentDocId).toBe("doc-99");
      expect(store.getState().viewer.currentPage).toBe(3);
    });

    it("should hydrate from serialized state", () => {
      const store = createAppStore();
      const doc: Document = {
        id: "doc-1",
        kind: "pdf",
        source: { type: "url", url: "https://example.com/doc.pdf" },
        metadata: {
          title: "Test Document",
          authors: ["Author 1"],
          lastOpenedAt: new Date().toISOString(),
          pageCount: 10,
        },
      };

      store.setState((prev) => {
        const documents = new Map(prev.library.documents);
        documents.set(doc.id, doc);
        return { library: { ...prev.library, documents } };
      });

      const serialized = serializeStore(store);
      const hydrated = createStoreFromSerialized(serialized);

      expect(hydrated.getState()).toEqual(store.getState());
    });
  });

  describe("serialization roundtrip", () => {
    it("should serialize and deserialize empty state", () => {
      const state = createInitialState();
      const serialized = serializeState(state);
      const deserialized = deserializeState(serialized);

      expect(deserialized).toEqual(state);
    });

    it("should serialize and deserialize state with documents", () => {
      const state = createInitialState();
      const doc: Document = {
        id: "doc-1",
        kind: "pdf",
        source: { type: "url", url: "https://example.com/doc.pdf" },
        metadata: {
          title: "Test Document",
          authors: ["Author 1"],
          lastOpenedAt: new Date().toISOString(),
          pageCount: 10,
        },
      };

      state.library.documents.set(doc.id, doc);

      const serialized = serializeState(state);
      const deserialized = deserializeState(serialized);

      expect(deserialized.library.documents.get(doc.id)).toEqual(doc);
    });

    it("should serialize and deserialize state with notes", () => {
      const state = createInitialState();
      const note = createNote("note-1", {
        title: "Test Note",
        body: "This is a test note",
        tags: ["test", "example"],
        anchors: [{ docId: "doc-1", page: 5 }],
      });

      state.notes.notes.set(note.frontmatter.id, note);
      state.notes.byDocument.set("doc-1", new Set(["note-1"]));
      state.notes.byTag.set("test", new Set(["note-1"]));
      state.notes.byTag.set("example", new Set(["note-1"]));

      const serialized = serializeState(state);
      const deserialized = deserializeState(serialized);

      expect(deserialized.notes.notes.get("note-1")).toEqual(note);
      expect(deserialized.notes.byDocument.get("doc-1")).toEqual(new Set(["note-1"]));
      expect(deserialized.notes.byTag.get("test")).toEqual(new Set(["note-1"]));
    });

    it("should preserve viewer state", () => {
      const state = createInitialState();
      state.viewer.currentDocId = "doc-1";
      state.viewer.currentPage = 5;
      state.viewer.zoom = 1.5;
      state.viewer.rotation = 90;
      state.viewer.sidebarOpen = false;

      const serialized = serializeState(state);
      const deserialized = deserializeState(serialized);

      expect(deserialized.viewer).toEqual(state.viewer);
    });

    it("should handle annotations with indices", () => {
      const state = createInitialState();
      const annotation = {
        id: "ann-1",
        type: "highlight" as const,
        docId: "doc-1",
        page: 3,
        rects: [{ x1: 0, y1: 0, x2: 100, y2: 20 }],
        color: "#ff0000",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      state.annotations.annotations.set(annotation.id, annotation);
      state.annotations.byDocument.set("doc-1", new Set(["ann-1"]));
      state.annotations.byPage.set("doc-1:3", new Set(["ann-1"]));

      const serialized = serializeState(state);
      const deserialized = deserializeState(serialized);

      expect(deserialized.annotations.annotations.get("ann-1")).toEqual(annotation);
      expect(deserialized.annotations.byDocument.get("doc-1")).toEqual(new Set(["ann-1"]));
      expect(deserialized.annotations.byPage.get("doc-1:3")).toEqual(new Set(["ann-1"]));
    });

    it("should handle jobs with active job IDs", () => {
      const state = createInitialState();
      const job = {
        id: "job-1",
        type: "compress",
        status: "running" as const,
        createdAt: new Date().toISOString(),
        progress: 50,
        results: [],
      };

      state.jobs.jobs.set(job.id, job);
      state.jobs.activeJobIds.add(job.id);

      const serialized = serializeState(state);
      const deserialized = deserializeState(serialized);

      expect(deserialized.jobs.jobs.get("job-1")).toEqual(job);
      expect(deserialized.jobs.activeJobIds).toEqual(new Set(["job-1"]));
    });
  });
});
