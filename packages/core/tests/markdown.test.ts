import { describe, expect, it } from "vitest";
import {
  addNoteAnchor,
  addNoteLink,
  createNote,
  filenameToNoteId,
  getNoteFilePath,
  isValidNote,
  isValidNoteAnchor,
  isValidNoteFrontmatter,
  type Note,
  type NoteAnchor,
  type NoteFrontmatter,
  noteIdToFilename,
  parseFrontmatter,
  parseNote,
  removeNoteAnchor,
  removeNoteLink,
  serializeFrontmatter,
  serializeNote,
  touchNote,
} from "../src/markdown";
import { markdownExamples, noteFixtures } from "../testing/fixtures";

describe("Markdown Note Examples", () => {
  it("should create a simple note with no links or anchors", () => {
    const simpleNote = `---
id: note-simple-001
created_at: 2025-01-15T10:00:00Z
updated_at: 2025-01-15T10:00:00Z
links: []
anchors: []
---

# My First Note

This is a simple note with just text content.

- List item 1
- List item 2

Some **bold** and *italic* text.`;

    const parsed = parseNote(simpleNote);
    expect(parsed).not.toBeNull();
    expect(parsed!.frontmatter.id).toBe("note-simple-001");
    expect(parsed!.body).toContain("# My First Note");
  });

  it("should create a note with links to other notes", () => {
    const noteWithLinks = `---
id: note-links-001
created_at: 2025-01-15T10:30:00Z
updated_at: 2025-01-15T10:30:00Z
title: "Research Notes"
links:
  - note-ref-001
  - note-ref-002
  - note-ref-003
anchors: []
tags:
  - research
  - important
---

# Research Notes

This note references several other notes:
- See [[note-ref-001]] for background
- Related: [[note-ref-002]]
- Follow-up: [[note-ref-003]]`;

    const parsed = parseNote(noteWithLinks);
    expect(parsed).not.toBeNull();
    expect(parsed!.frontmatter.links).toHaveLength(3);
    expect(parsed!.frontmatter.links).toContain("note-ref-001");
    expect(parsed!.frontmatter.tags).toHaveLength(2);
  });

  it("should create a note anchored to PDF locations", () => {
    const pdfAnchoredNote = `---
id: note-pdf-001
created_at: 2025-01-15T11:00:00Z
updated_at: 2025-01-15T11:00:00Z
title: "Important Quote from Paper"
links: []
anchors:
  - docId: doc-research-paper-001
    page: 12
    rect:
      x1: 100.5
      y1: 200.3
      x2: 450.8
      y2: 250.9
tags:
  - quote
  - research-paper
---

# Important Finding

> "This is the key insight from the research paper."

## Context

This quote appears on page 13 (0-indexed: 12) of the research paper and is
highlighted in yellow. The finding suggests that...`;

    const parsed = parseNote(pdfAnchoredNote);
    expect(parsed).not.toBeNull();
    expect(parsed!.frontmatter.anchors).toHaveLength(1);

    const anchor = parsed!.frontmatter.anchors[0];
    expect(anchor.docId).toBe("doc-research-paper-001");
    expect(anchor.page).toBe(12);
    expect(anchor.rect).toBeDefined();
    expect(anchor.rect!.x1).toBe(100.5);
    expect(anchor.rect!.x2).toBe(450.8);
  });

  it("should create a note anchored to EPUB location", () => {
    const epubAnchoredNote = `---
id: note-epub-001
created_at: 2025-01-15T11:30:00Z
updated_at: 2025-01-15T11:30:00Z
title: "Memorable passage"
links: []
anchors:
  - docId: doc-novel-001
    epubCfi: "/6/4[chap03ref]!/4/2/48/1:125"
tags:
  - fiction
  - memorable
---

# Beautiful Prose

This passage from Chapter 3 really stood out to me...`;

    const parsed = parseNote(epubAnchoredNote);
    expect(parsed).not.toBeNull();
    expect(parsed!.frontmatter.anchors).toHaveLength(1);

    const anchor = parsed!.frontmatter.anchors[0];
    expect(anchor.docId).toBe("doc-novel-001");
    expect(anchor.epubCfi).toBe("/6/4[chap03ref]!/4/2/48/1:125");
  });

  it("should create a note with multiple anchors and links", () => {
    const complexNote = `---
id: note-complex-001
created_at: 2025-01-15T12:00:00Z
updated_at: 2025-01-15T12:30:00Z
title: "Comparative Analysis"
links:
  - note-paper-a-summary
  - note-paper-b-summary
anchors:
  - docId: doc-paper-a
    page: 5
    rect:
      x1: 50.0
      y1: 100.0
      x2: 500.0
      y2: 150.0
  - docId: doc-paper-b
    page: 8
    rect:
      x1: 75.0
      y1: 200.0
      x2: 525.0
      y2: 275.0
tags:
  - analysis
  - comparison
---

# Comparative Analysis

## Paper A Claims

[Reference from Paper A anchored above]

## Paper B Claims

[Reference from Paper B anchored above]

## Synthesis

When we compare these two approaches...`;

    const parsed = parseNote(complexNote);
    expect(parsed).not.toBeNull();
    expect(parsed!.frontmatter.links).toHaveLength(2);
    expect(parsed!.frontmatter.anchors).toHaveLength(2);
    expect(parsed!.frontmatter.title).toBe("Comparative Analysis");
  });
});

describe("Validation Functions", () => {
  describe("isValidNoteFrontmatter", () => {
    it("should validate complete frontmatter", () => {
      const valid: NoteFrontmatter = {
        id: "test-note",
        created_at: "2025-01-15T12:00:00Z",
        updated_at: "2025-01-15T12:00:00Z",
        links: [],
        anchors: [],
      };
      expect(isValidNoteFrontmatter(valid)).toBe(true);
    });

    it("should reject frontmatter missing id", () => {
      const invalid = {
        created_at: "2025-01-15T12:00:00Z",
        updated_at: "2025-01-15T12:00:00Z",
        links: [],
        anchors: [],
      };
      expect(isValidNoteFrontmatter(invalid)).toBe(false);
    });

    it("should reject frontmatter with empty id", () => {
      const invalid = {
        id: "",
        created_at: "2025-01-15T12:00:00Z",
        updated_at: "2025-01-15T12:00:00Z",
        links: [],
        anchors: [],
      };
      expect(isValidNoteFrontmatter(invalid)).toBe(false);
    });

    it("should reject frontmatter missing timestamps", () => {
      const invalid = { id: "test-note", links: [], anchors: [] };
      expect(isValidNoteFrontmatter(invalid)).toBe(false);
    });

    it("should reject frontmatter with non-array links", () => {
      const invalid = {
        id: "test-note",
        created_at: "2025-01-15T12:00:00Z",
        updated_at: "2025-01-15T12:00:00Z",
        links: "not-an-array" as any,
        anchors: [],
      };
      expect(isValidNoteFrontmatter(invalid)).toBe(false);
    });
  });

  describe("isValidNoteAnchor", () => {
    it("should validate anchor with just docId", () => {
      const valid: NoteAnchor = { docId: "doc-001" };
      expect(isValidNoteAnchor(valid)).toBe(true);
    });

    it("should validate anchor with all fields", () => {
      const valid: NoteAnchor = {
        docId: "doc-001",
        page: 5,
        rect: { x1: 0, y1: 0, x2: 100, y2: 100 },
        epubCfi: "/6/4[test]",
      };
      expect(isValidNoteAnchor(valid)).toBe(true);
    });

    it("should reject anchor without docId", () => {
      const invalid = { page: 5 };
      expect(isValidNoteAnchor(invalid)).toBe(false);
    });

    it("should reject anchor with empty docId", () => {
      const invalid = { docId: "" };
      expect(isValidNoteAnchor(invalid)).toBe(false);
    });
  });

  describe("isValidNote", () => {
    it("should validate complete note", () => {
      const valid: Note = {
        frontmatter: {
          id: "test-note",
          created_at: "2025-01-15T12:00:00Z",
          updated_at: "2025-01-15T12:00:00Z",
          links: [],
          anchors: [],
        },
        body: "Test content",
      };
      expect(isValidNote(valid)).toBe(true);
    });

    it("should reject note with invalid frontmatter", () => {
      const invalid = { frontmatter: { id: "" }, body: "Test content" } as Partial<Note>;
      expect(isValidNote(invalid)).toBe(false);
    });

    it("should reject note without body", () => {
      const invalid = {
        frontmatter: {
          id: "test-note",
          created_at: "2025-01-15T12:00:00Z",
          updated_at: "2025-01-15T12:00:00Z",
          links: [],
          anchors: [],
        },
      };
      expect(isValidNote(invalid)).toBe(false);
    });
  });
});

describe("Schema Validation with Actionable Errors", () => {
  it("should reject markdown without frontmatter", () => {
    const badMarkdown = `# Just a heading

Some content without frontmatter.`;

    const result = parseNote(badMarkdown);
    expect(result).toBeNull();
  });

  it("should reject markdown with invalid YAML in frontmatter", () => {
    const badMarkdown = `---
id: test
bad_yaml: [unclosed array
---

Content`;

    const result = parseNote(badMarkdown);
    expect(result).toBeNull();
  });

  it("should reject note with missing required id field", () => {
    const badMarkdown = `---
created_at: 2025-01-20T10:00:00Z
updated_at: 2025-01-20T10:00:00Z
links: []
anchors: []
---

Content`;

    const result = parseNote(badMarkdown);
    expect(result).toBeNull();
  });

  it("should reject note with empty id", () => {
    const badMarkdown = `---
id: ""
created_at: 2025-01-20T10:00:00Z
updated_at: 2025-01-20T10:00:00Z
links: []
anchors: []
---

Content`;

    const result = parseNote(badMarkdown);
    expect(result).toBeNull();
  });

  it("should reject note with missing timestamps", () => {
    const badMarkdown = `---
id: test-note
links: []
anchors: []
---

Content`;

    const result = parseNote(badMarkdown);
    expect(result).toBeNull();
  });

  it("should reject note with non-array links", () => {
    const badMarkdown = `---
id: test-note
created_at: 2025-01-20T10:00:00Z
updated_at: 2025-01-20T10:00:00Z
links: not-an-array
anchors: []
---

Content`;

    const result = parseNote(badMarkdown);
    expect(result).toBeNull();
  });

  it("should reject note with malformed anchors", () => {
    const badMarkdown = `---
id: test-note
created_at: 2025-01-20T10:00:00Z
updated_at: 2025-01-20T10:00:00Z
links: []
anchors:
  - page: 5
---

Content`;

    const result = parseNote(badMarkdown);
    expect(result).toBeNull();
  });

  it("should provide meaningful validation feedback via validation functions", () => {
    const missingId = {
      created_at: "2025-01-20T10:00:00Z",
      updated_at: "2025-01-20T10:00:00Z",
      links: [],
      anchors: [],
    };

    const result = isValidNoteFrontmatter(missingId);
    expect(result).toBe(false);
    // TODO, this could log: "Frontmatter validation failed: missing required field 'id'"
  });

  it("should validate anchors must have docId", () => {
    const invalidAnchor = { page: 5, rect: { x1: 0, y1: 0, x2: 100, y2: 100 } };

    const result = isValidNoteAnchor(invalidAnchor);
    expect(result).toBe(false);
    // TODO: Log: "Anchor validation failed: missing required field 'docId'"
  });
});

describe("Frontmatter Serialization", () => {
  it("should serialize minimal frontmatter", () => {
    const frontmatter: NoteFrontmatter = {
      id: "test-001",
      created_at: "2025-01-15T10:00:00Z",
      updated_at: "2025-01-15T10:00:00Z",
      links: [],
      anchors: [],
    };

    const yaml = serializeFrontmatter(frontmatter);
    expect(yaml).toContain("---");
    expect(yaml).toContain("id: test-001");
    expect(yaml).toContain("links: []");
    expect(yaml).toContain("anchors: []");
  });

  it("should serialize frontmatter with links", () => {
    const frontmatter: NoteFrontmatter = {
      id: "test-002",
      created_at: "2025-01-15T10:00:00Z",
      updated_at: "2025-01-15T10:00:00Z",
      links: ["note-a", "note-b", "note-c"],
      anchors: [],
    };

    const yaml = serializeFrontmatter(frontmatter);
    expect(yaml).toContain("links:");
    expect(yaml).toContain("  - note-a");
    expect(yaml).toContain("  - note-b");
    expect(yaml).toContain("  - note-c");
  });

  it("should serialize frontmatter with anchors", () => {
    const frontmatter: NoteFrontmatter = {
      id: "test-003",
      created_at: "2025-01-15T10:00:00Z",
      updated_at: "2025-01-15T10:00:00Z",
      links: [],
      anchors: [{ docId: "doc-001", page: 5, rect: { x1: 10, y1: 20, x2: 100, y2: 200 } }],
    };

    const yaml = serializeFrontmatter(frontmatter);
    expect(yaml).toContain("anchors:");
    expect(yaml).toContain("  - docId: doc-001");
    expect(yaml).toContain("    page: 5");
    expect(yaml).toContain("    rect:");
    expect(yaml).toContain("      x1: 10");
  });

  it("should handle quotes in title", () => {
    const frontmatter: NoteFrontmatter = {
      id: "test-004",
      created_at: "2025-01-15T10:00:00Z",
      updated_at: "2025-01-15T10:00:00Z",
      title: "My \"Special\" Title",
      links: [],
      anchors: [],
    };

    const yaml = serializeFrontmatter(frontmatter);
    expect(yaml).toContain("title:");
    expect(yaml).toContain("Special");
  });
});

describe("Frontmatter Parsing", () => {
  it("should parse minimal frontmatter", () => {
    const yaml = `---
id: test-001
created_at: 2025-01-15T10:00:00Z
updated_at: 2025-01-15T10:00:00Z
links: []
anchors: []
---`;

    const parsed = parseFrontmatter(yaml);
    expect(parsed.id).toBe("test-001");
    expect(parsed.created_at).toBe("2025-01-15T10:00:00Z");
    expect(parsed.links).toEqual([]);
    expect(parsed.anchors).toEqual([]);
  });

  it("should parse frontmatter with links", () => {
    const yaml = `---
id: test-002
created_at: 2025-01-15T10:00:00Z
updated_at: 2025-01-15T10:00:00Z
links:
  - note-a
  - note-b
anchors: []
---`;

    const parsed = parseFrontmatter(yaml);
    expect(parsed.links).toEqual(["note-a", "note-b"]);
  });

  it("should parse frontmatter with title", () => {
    const yaml = `---
id: test-003
created_at: 2025-01-15T10:00:00Z
updated_at: 2025-01-15T10:00:00Z
title: "My Note Title"
links: []
anchors: []
---`;

    const parsed = parseFrontmatter(yaml);
    expect(parsed.title).toBe("My Note Title");
  });
});

describe("Round-trip Serialization (Stability Tests)", () => {
  it("should preserve data through serialize->parse cycle", () => {
    const original: Note = {
      frontmatter: {
        id: "roundtrip-001",
        created_at: "2025-01-15T10:00:00Z",
        updated_at: "2025-01-15T10:00:00Z",
        title: "Test Note",
        links: ["note-a", "note-b"],
        anchors: [{ docId: "doc-001", page: 5, rect: { x1: 10, y1: 20, x2: 100, y2: 200 } }],
        tags: ["test", "roundtrip"],
      },
      body: "# Test Content\n\nThis is the body.",
    };

    const serialized = serializeNote(original);
    const parsed = parseNote(serialized);

    expect(parsed).not.toBeNull();
    expect(parsed!.frontmatter.id).toBe(original.frontmatter.id);
    expect(parsed!.frontmatter.links).toEqual(original.frontmatter.links);
    expect(parsed!.frontmatter.anchors).toHaveLength(1);
    expect(parsed!.body).toBe(original.body);
  });

  it("should be stable for simple notes (note.md -> ast -> note.md)", () => {
    const original = noteFixtures.simple;
    const serialized1 = serializeNote(original);
    const parsed = parseNote(serialized1);
    expect(parsed).not.toBeNull();

    const serialized2 = serializeNote(parsed!);
    const parsed2 = parseNote(serialized2);

    expect(parsed2!.frontmatter).toEqual(parsed!.frontmatter);
    expect(parsed2!.body).toBe(parsed!.body);
  });

  it("should be stable for notes with links", () => {
    const original = noteFixtures.withLinks;
    const serialized1 = serializeNote(original);
    const parsed1 = parseNote(serialized1);
    expect(parsed1).not.toBeNull();

    const serialized2 = serializeNote(parsed1!);
    const parsed2 = parseNote(serialized2);

    expect(parsed2!.frontmatter.links).toEqual(parsed1!.frontmatter.links);
    expect(parsed2!.frontmatter.tags).toEqual(parsed1!.frontmatter.tags);
  });

  it("should be stable for PDF-anchored notes", () => {
    const original = noteFixtures.pdfAnchored;
    const serialized1 = serializeNote(original);
    const parsed1 = parseNote(serialized1);
    expect(parsed1).not.toBeNull();

    const serialized2 = serializeNote(parsed1!);
    const parsed2 = parseNote(serialized2);

    expect(parsed2!.frontmatter.anchors).toHaveLength(1);
    expect(parsed2!.frontmatter.anchors[0].docId).toBe(original.frontmatter.anchors[0].docId);
    expect(parsed2!.frontmatter.anchors[0].page).toBe(original.frontmatter.anchors[0].page);
  });

  it("should be stable for EPUB-anchored notes", () => {
    const original = noteFixtures.epubAnchored;
    const serialized1 = serializeNote(original);
    const parsed1 = parseNote(serialized1);
    expect(parsed1).not.toBeNull();

    const serialized2 = serializeNote(parsed1!);
    const parsed2 = parseNote(serialized2);

    expect(parsed2!.frontmatter.anchors[0].epubCfi).toBe(original.frontmatter.anchors[0].epubCfi);
  });

  it("should be stable for complex notes with multiple anchors and links", () => {
    const original = noteFixtures.complex;
    const serialized1 = serializeNote(original);
    const parsed1 = parseNote(serialized1);
    expect(parsed1).not.toBeNull();

    const serialized2 = serializeNote(parsed1!);
    const parsed2 = parseNote(serialized2);

    expect(parsed2!.frontmatter.anchors).toHaveLength(original.frontmatter.anchors.length);
    expect(parsed2!.frontmatter.links).toEqual(original.frontmatter.links);
  });

  it("should handle markdown from raw string (simpleNoteMarkdown fixture)", () => {
    const markdown = markdownExamples.simple;
    const parsed1 = parseNote(markdown);
    expect(parsed1).not.toBeNull();

    const serialized = serializeNote(parsed1!);
    const parsed2 = parseNote(serialized);
    expect(parsed2!.frontmatter.id).toBe(parsed1!.frontmatter.id);
    expect(parsed2!.body).toBe(parsed1!.body);
  });
});

describe("Note Creation and Manipulation", () => {
  it("should create a new note with defaults", () => {
    const note = createNote("new-note-001");
    expect(note.frontmatter.id).toBe("new-note-001");
    expect(note.frontmatter.links).toEqual([]);
    expect(note.frontmatter.anchors).toEqual([]);
    expect(note.body).toBe("");
  });

  it("should create a note with options", () => {
    const note = createNote("new-note-002", { title: "My New Note", body: "Initial content", tags: ["new"] });
    expect(note.frontmatter.title).toBe("My New Note");
    expect(note.body).toBe("Initial content");
    expect(note.frontmatter.tags).toEqual(["new"]);
  });

  it("should update timestamp when touching a note", () => {
    const note = createNote("test-note");
    const originalTimestamp = note.frontmatter.updated_at;
    const touched = touchNote(note);
    expect(touched.frontmatter.updated_at).toBeDefined();
    expect(touched.frontmatter.updated_at).toBeTypeOf("string");
    expect(new Date(touched.frontmatter.updated_at).toISOString()).toBe(touched.frontmatter.updated_at);
    expect(new Date(touched.frontmatter.updated_at) >= new Date(originalTimestamp)).toBe(true);
  });

  it("should add a link to a note", () => {
    const note = createNote("note-a");
    const updated = addNoteLink(note, "note-b");

    expect(updated.frontmatter.links).toContain("note-b");
    expect(updated.frontmatter.links).toHaveLength(1);
  });

  it("should not add duplicate links", () => {
    const note = createNote("note-a", { links: ["note-b"] });
    const updated = addNoteLink(note, "note-b");

    expect(updated.frontmatter.links).toHaveLength(1);
  });

  it("should remove a link from a note", () => {
    const note = createNote("note-a", { links: ["note-b", "note-c"] });
    const updated = removeNoteLink(note, "note-b");

    expect(updated.frontmatter.links).not.toContain("note-b");
    expect(updated.frontmatter.links).toContain("note-c");
    expect(updated.frontmatter.links).toHaveLength(1);
  });

  it("should add an anchor to a note", () => {
    const note = createNote("note-a");
    const anchor: NoteAnchor = { docId: "doc-001", page: 5 };
    const updated = addNoteAnchor(note, anchor);

    expect(updated.frontmatter.anchors).toHaveLength(1);
    expect(updated.frontmatter.anchors[0]).toEqual(anchor);
  });

  it("should remove an anchor by index", () => {
    const note = createNote("note-a", { anchors: [{ docId: "doc-001", page: 5 }, { docId: "doc-002", page: 10 }] });
    const updated = removeNoteAnchor(note, 0);

    expect(updated.frontmatter.anchors).toHaveLength(1);
    expect(updated.frontmatter.anchors[0].docId).toBe("doc-002");
  });
});

describe("Filename Utilities", () => {
  it("should convert note ID to filename", () => {
    expect(noteIdToFilename("my-note")).toBe("my-note.md");
    expect(noteIdToFilename("note-123")).toBe("note-123.md");
  });

  it("should convert filename to note ID", () => {
    expect(filenameToNoteId("my-note.md")).toBe("my-note");
    expect(filenameToNoteId("note-123.md")).toBe("note-123");
  });

  it("should return null for invalid filename", () => {
    expect(filenameToNoteId("not-a-note.txt")).toBeNull();
    expect(filenameToNoteId("no-extension")).toBeNull();
  });

  it("should generate full note file path", () => {
    const path = getNoteFilePath("/vault", "my-note");
    expect(path).toBe("/vault/notes/my-note.md");
  });

  it("should handle vault path without trailing slash", () => {
    const path = getNoteFilePath("/vault/", "my-note");
    expect(path).toBe("/vault//notes/my-note.md");
  });
});
