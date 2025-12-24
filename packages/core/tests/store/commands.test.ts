import { describe, expect, it } from "vitest";
import type { Document } from "../../src/domain";
import { createNote } from "../../src/markdown";
import type { AnyCommand } from "../../src/store/commands";
import { applyCommand, applyCommands, createTimestamp } from "../../src/store/commands";
import { createInitialState } from "../../src/store/state";

describe("commands", () => {
  describe("library commands", () => {
    it("should add a document", () => {
      const state = createInitialState();
      const doc: Document = {
        id: "doc-1",
        kind: "pdf",
        source: { type: "url", url: "https://example.com/test.pdf" },
        metadata: { title: "Test Doc", authors: [], lastOpenedAt: new Date().toISOString() },
      };

      const newState = applyCommand(state, {
        type: "library/addDocument",
        timestamp: createTimestamp(),
        document: doc,
      });

      expect(newState.library.documents.get("doc-1")).toEqual(doc);
      expect(newState.library.documents.size).toBe(1);
    });

    it("should remove a document", () => {
      const state = createInitialState();
      const doc: Document = {
        id: "doc-1",
        kind: "pdf",
        source: { type: "url", url: "https://example.com/test.pdf" },
        metadata: { title: "Test Doc", authors: [], lastOpenedAt: new Date().toISOString() },
      };

      state.library.documents.set(doc.id, doc);

      const newState = applyCommand(state, {
        type: "library/removeDocument",
        timestamp: createTimestamp(),
        docId: "doc-1",
      });

      expect(newState.library.documents.has("doc-1")).toBe(false);
      expect(newState.library.documents.size).toBe(0);
    });

    it("should update a document", () => {
      const state = createInitialState();
      const doc: Document = {
        id: "doc-1",
        kind: "pdf",
        source: { type: "url", url: "https://example.com/test.pdf" },
        metadata: { title: "Old Title", authors: [], lastOpenedAt: new Date().toISOString() },
      };

      state.library.documents.set(doc.id, doc);

      const newState = applyCommand(state, {
        type: "library/updateDocument",
        timestamp: createTimestamp(),
        docId: "doc-1",
        updates: { metadata: { ...doc.metadata, title: "New Title" } },
      });

      expect(newState.library.documents.get("doc-1")?.metadata.title).toBe("New Title");
    });
  });

  describe("viewer commands", () => {
    it("should open a document", () => {
      const state = createInitialState();

      const newState = applyCommand(state, {
        type: "viewer/openDocument",
        timestamp: createTimestamp(),
        docId: "doc-1",
      });

      expect(newState.viewer.currentDocId).toBe("doc-1");
      expect(newState.viewer.currentPage).toBe(0);
      expect(newState.viewer.zoom).toBe(1.0);
      expect(newState.viewer.rotation).toBe(0);
    });

    it("should close a document", () => {
      const state = createInitialState();
      state.viewer.currentDocId = "doc-1";
      state.viewer.currentPage = 5;

      const newState = applyCommand(state, { type: "viewer/closeDocument", timestamp: createTimestamp() });

      expect(newState.viewer.currentDocId).toBe(null);
      expect(newState.viewer.currentPage).toBe(0);
    });

    it("should set page", () => {
      const state = createInitialState();

      const newState = applyCommand(state, { type: "viewer/setPage", timestamp: createTimestamp(), page: 10 });

      expect(newState.viewer.currentPage).toBe(10);
    });

    it("should set zoom", () => {
      const state = createInitialState();

      const newState = applyCommand(state, { type: "viewer/setZoom", timestamp: createTimestamp(), zoom: 1.5 });

      expect(newState.viewer.zoom).toBe(1.5);
    });

    it("should set rotation", () => {
      const state = createInitialState();

      const newState = applyCommand(state, { type: "viewer/setRotation", timestamp: createTimestamp(), rotation: 90 });

      expect(newState.viewer.rotation).toBe(90);
    });

    it("should toggle sidebar", () => {
      const state = createInitialState();
      const initialSidebarState = state.viewer.sidebarOpen;

      const newState = applyCommand(state, { type: "viewer/toggleSidebar", timestamp: createTimestamp() });

      expect(newState.viewer.sidebarOpen).toBe(!initialSidebarState);
    });
  });

  describe("annotation commands", () => {
    it("should add an annotation with indices", () => {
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

      const newState = applyCommand(state, {
        type: "annotations/addAnnotation",
        timestamp: createTimestamp(),
        annotation,
      });

      expect(newState.annotations.annotations.get("ann-1")).toEqual(annotation);
      expect(newState.annotations.byDocument.get("doc-1")).toEqual(new Set(["ann-1"]));
      expect(newState.annotations.byPage.get("doc-1:3")).toEqual(new Set(["ann-1"]));
    });

    it("should remove an annotation and update indices", () => {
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

      const newState = applyCommand(state, {
        type: "annotations/removeAnnotation",
        timestamp: createTimestamp(),
        annotationId: "ann-1",
      });

      expect(newState.annotations.annotations.has("ann-1")).toBe(false);
      expect(newState.annotations.byDocument.has("doc-1")).toBe(false);
      expect(newState.annotations.byPage.has("doc-1:3")).toBe(false);
    });

    it("should update an annotation", () => {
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

      const newState = applyCommand(state, {
        type: "annotations/updateAnnotation",
        timestamp: createTimestamp(),
        annotationId: "ann-1",
        updates: { color: "#00ff00" },
      });

      const updated = newState.annotations.annotations.get("ann-1");
      expect(updated?.type).toBe("highlight");
      if (updated?.type === "highlight") {
        expect(updated.color).toBe("#00ff00");
      }
    });
  });

  describe("note commands", () => {
    it("should add a note with indices", () => {
      const state = createInitialState();
      const note = createNote("note-1", {
        title: "Test Note",
        body: "Body",
        tags: ["test"],
        anchors: [{ docId: "doc-1", page: 5 }],
      });

      const newState = applyCommand(state, { type: "notes/addNote", timestamp: createTimestamp(), note });

      expect(newState.notes.notes.get("note-1")).toEqual(note);
      expect(newState.notes.byDocument.get("doc-1")).toEqual(new Set(["note-1"]));
      expect(newState.notes.byTag.get("test")).toEqual(new Set(["note-1"]));
    });

    it("should remove a note and update indices", () => {
      const state = createInitialState();
      const note = createNote("note-1", { tags: ["test"], anchors: [{ docId: "doc-1" }] });

      state.notes.notes.set("note-1", note);
      state.notes.byDocument.set("doc-1", new Set(["note-1"]));
      state.notes.byTag.set("test", new Set(["note-1"]));

      const newState = applyCommand(state, {
        type: "notes/removeNote",
        timestamp: createTimestamp(),
        noteId: "note-1",
      });

      expect(newState.notes.notes.has("note-1")).toBe(false);
      expect(newState.notes.byDocument.has("doc-1")).toBe(false);
      expect(newState.notes.byTag.has("test")).toBe(false);
    });

    it("should update a note and reindex", () => {
      const state = createInitialState();
      const note = createNote("note-1", { tags: ["old"], anchors: [{ docId: "doc-1" }] });

      state.notes.notes.set("note-1", note);
      state.notes.byDocument.set("doc-1", new Set(["note-1"]));
      state.notes.byTag.set("old", new Set(["note-1"]));

      const updatedNote = createNote("note-1", { tags: ["new"], anchors: [{ docId: "doc-2" }] });

      const newState = applyCommand(state, {
        type: "notes/updateNote",
        timestamp: createTimestamp(),
        noteId: "note-1",
        updates: { frontmatter: updatedNote.frontmatter },
      });

      expect(newState.notes.byTag.has("old")).toBe(false);
      expect(newState.notes.byTag.get("new")).toEqual(new Set(["note-1"]));
      expect(newState.notes.byDocument.has("doc-1")).toBe(false);
      expect(newState.notes.byDocument.get("doc-2")).toEqual(new Set(["note-1"]));
    });
  });

  describe("job commands", () => {
    it("should add a job", () => {
      const state = createInitialState();
      const job = {
        id: "job-1",
        type: "compress",
        status: "pending" as const,
        createdAt: new Date().toISOString(),
        progress: 0,
        results: [],
      };

      const newState = applyCommand(state, { type: "jobs/addJob", timestamp: createTimestamp(), job });

      expect(newState.jobs.jobs.get("job-1")).toEqual(job);
      expect(newState.jobs.activeJobIds.has("job-1")).toBe(true);
    });

    it("should update a job and manage active status", () => {
      const state = createInitialState();
      const job = {
        id: "job-1",
        type: "compress",
        status: "running" as const,
        createdAt: new Date().toISOString(),
        progress: 50,
        results: [],
      };

      state.jobs.jobs.set("job-1", job);
      state.jobs.activeJobIds.add("job-1");

      const newState = applyCommand(state, {
        type: "jobs/updateJob",
        timestamp: createTimestamp(),
        jobId: "job-1",
        updates: { status: "completed" as const, progress: 100 },
      });

      expect(newState.jobs.jobs.get("job-1")?.status).toBe("completed");
      expect(newState.jobs.activeJobIds.has("job-1")).toBe(false);
    });

    it("should remove a job", () => {
      const state = createInitialState();
      const job = {
        id: "job-1",
        type: "compress",
        status: "completed" as const,
        createdAt: new Date().toISOString(),
        progress: 100,
        results: [],
      };

      state.jobs.jobs.set("job-1", job);

      const newState = applyCommand(state, { type: "jobs/removeJob", timestamp: createTimestamp(), jobId: "job-1" });

      expect(newState.jobs.jobs.has("job-1")).toBe(false);
    });
  });

  describe("applyCommands - determinism", () => {
    it("should apply multiple commands in sequence", () => {
      const state = createInitialState();
      const commands: AnyCommand[] = [{ type: "viewer/setPage", timestamp: createTimestamp(), page: 5 }, {
        type: "viewer/setZoom",
        timestamp: createTimestamp(),
        zoom: 1.5,
      }, { type: "viewer/setRotation", timestamp: createTimestamp(), rotation: 90 }];

      const newState = applyCommands(state, commands);

      expect(newState.viewer.currentPage).toBe(5);
      expect(newState.viewer.zoom).toBe(1.5);
      expect(newState.viewer.rotation).toBe(90);
    });

    it("should be deterministic - same commands produce same state", () => {
      const state1 = createInitialState();
      const state2 = createInitialState();

      const doc: Document = {
        id: "doc-1",
        kind: "pdf",
        source: { type: "url", url: "https://example.com/test.pdf" },
        metadata: { title: "Test", authors: [], lastOpenedAt: "2025-01-01T00:00:00.000Z" },
      };

      const commands: AnyCommand[] = [
        { type: "library/addDocument", timestamp: "2025-01-01T00:00:00.000Z", document: doc },
        { type: "viewer/openDocument", timestamp: "2025-01-01T00:00:01.000Z", docId: "doc-1" },
        { type: "viewer/setPage", timestamp: "2025-01-01T00:00:02.000Z", page: 10 },
      ];

      const result1 = applyCommands(state1, commands);
      const result2 = applyCommands(state2, commands);

      expect(result1).toEqual(result2);
    });

    it("should preserve invariants - no dangling references", () => {
      const state = createInitialState();
      const note = createNote("note-1", { anchors: [{ docId: "doc-1", page: 5 }], links: ["note-2"] });
      const commands: AnyCommand[] = [{ type: "notes/addNote", timestamp: createTimestamp(), note }];
      const newState = applyCommands(state, commands);
      expect(newState.notes.notes.has("note-1")).toBe(true);
      expect(newState.notes.byDocument.get("doc-1")).toEqual(new Set(["note-1"]));

      const storedNote = newState.notes.notes.get("note-1");
      expect(storedNote?.frontmatter.anchors[0].docId).toBe("doc-1");
    });
  });
});
