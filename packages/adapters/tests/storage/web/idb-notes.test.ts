import { createNote, docId, type Note } from "marginalia-core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBNotes } from "../../../src/storage/web/idb-notes";

describe("IDBNotes", () => {
  let storage: IDBNotes;

  beforeEach(async () => {
    storage = new IDBNotes();
    await storage.initialize();
  });

  afterEach(async () => {
    const result = await storage.getAllNotes();
    if (result.ok) {
      for (const note of result.value) {
        await storage.deleteNote(note.frontmatter.id);
      }
    }
    storage.close();
  });

  describe("saveNote", () => {
    it("should save a note successfully", async () => {
      const testDocId = docId("test-doc-1");
      const note = createNote("note-1", {
        title: "Test Note",
        body: "This is a test note",
        anchors: [{ docId: testDocId }],
      });

      const result = await storage.saveNote(note);

      expect(result.ok).toBe(true);
    });

    it("should update an existing note", async () => {
      const testDocId = docId("test-doc-1");
      const note = createNote("note-1", {
        title: "Original Title",
        body: "Original body",
        anchors: [{ docId: testDocId }],
      });

      await storage.saveNote(note);

      const updatedNote: Note = {
        ...note,
        frontmatter: { ...note.frontmatter, title: "Updated Title", updated_at: new Date().toISOString() },
        body: "Updated body",
      };

      const result = await storage.saveNote(updatedNote);
      expect(result.ok).toBe(true);

      const retrieved = await storage.getNote("note-1");
      if (retrieved.ok) {
        expect(retrieved.value.frontmatter.title).toBe("Updated Title");
        expect(retrieved.value.body).toBe("Updated body");
      } else {
        throw new Error("Failed to retrieve note");
      }
    });
  });

  describe("getNote", () => {
    it("should retrieve a saved note", async () => {
      const testDocId = docId("test-doc-1");
      const note = createNote("note-1", { title: "Test Note", body: "Test body", anchors: [{ docId: testDocId }] });

      await storage.saveNote(note);
      const result = await storage.getNote("note-1");

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.frontmatter.id).toBe("note-1");
        expect(result.value.frontmatter.title).toBe("Test Note");
        expect(result.value.body).toBe("Test body");
      }
    });

    it("should return not-found error for non-existent note", async () => {
      const result = await storage.getNote("non-existent");

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.type).toBe("not-found");
      }
    });
  });

  describe("getNotes", () => {
    it("should retrieve all notes for a document", async () => {
      const testDocId = docId("test-doc-1");
      const otherDocId = docId("test-doc-2");

      const note1 = createNote("note-1", { title: "Note 1", anchors: [{ docId: testDocId }] });

      const note2 = createNote("note-2", { title: "Note 2", anchors: [{ docId: testDocId }] });

      const note3 = createNote("note-3", { title: "Note 3", anchors: [{ docId: otherDocId }] });

      await storage.saveNote(note1);
      await storage.saveNote(note2);
      await storage.saveNote(note3);

      const result = await storage.getNotes(testDocId);

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveLength(2);
        expect(result.value.map((n) => n.frontmatter.id).sort()).toEqual(["note-1", "note-2"]);
      }
    });

    it("should return empty array for document with no notes", async () => {
      const testDocId = docId("test-doc-1");
      const result = await storage.getNotes(testDocId);

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveLength(0);
      }
    });
  });

  describe("deleteNote", () => {
    it("should delete a note successfully", async () => {
      const testDocId = docId("test-doc-1");
      const note = createNote("note-1", { title: "Test Note", anchors: [{ docId: testDocId }] });

      await storage.saveNote(note);
      const deleteResult = await storage.deleteNote("note-1");

      expect(deleteResult.ok).toBe(true);

      const getResult = await storage.getNote("note-1");
      expect(getResult.ok).toBe(false);
    });
  });

  describe("getAllNotes", () => {
    it("should retrieve all notes across all documents", async () => {
      const doc1 = docId("test-doc-1");
      const doc2 = docId("test-doc-2");

      const note1 = createNote("note-1", { anchors: [{ docId: doc1 }] });
      const note2 = createNote("note-2", { anchors: [{ docId: doc2 }] });
      const note3 = createNote("note-3", { anchors: [{ docId: doc1 }] });

      await storage.saveNote(note1);
      await storage.saveNote(note2);
      await storage.saveNote(note3);

      const result = await storage.getAllNotes();

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveLength(3);
      }
    });
  });

  describe("searchNotes", () => {
    beforeEach(async () => {
      const testDocId = docId("test-doc-1");

      const note1 = createNote("note-1", {
        title: "React Patterns",
        body: "Useful React patterns for hooks and state management",
        tags: ["react", "javascript"],
        anchors: [{ docId: testDocId }],
      });

      const note2 = createNote("note-2", {
        title: "TypeScript Tips",
        body: "Advanced TypeScript type manipulation techniques",
        tags: ["typescript", "javascript"],
        anchors: [{ docId: testDocId }],
      });

      const note3 = createNote("note-3", {
        title: "CSS Grid",
        body: "Modern CSS Grid layout examples",
        tags: ["css", "layout"],
        anchors: [{ docId: testDocId }],
      });

      await storage.saveNote(note1);
      await storage.saveNote(note2);
      await storage.saveNote(note3);
    });

    it("should find notes by title", async () => {
      const result = await storage.searchNotes("React");

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].frontmatter.title).toBe("React Patterns");
      }
    });

    it("should find notes by body content", async () => {
      const result = await storage.searchNotes("hooks");

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].frontmatter.id).toBe("note-1");
      }
    });

    it("should find notes by tags", async () => {
      const result = await storage.searchNotes("javascript");

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveLength(2);
        const ids = result.value.map((n) => n.frontmatter.id).sort();
        expect(ids).toEqual(["note-1", "note-2"]);
      }
    });

    it("should be case-insensitive", async () => {
      const result = await storage.searchNotes("TYPESCRIPT");

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveLength(1);
      }
    });

    it("should return empty array for no matches", async () => {
      const result = await storage.searchNotes("nonexistent");

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveLength(0);
      }
    });
  });
});
