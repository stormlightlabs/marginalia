import { describe, expect, it } from "vitest";
import {
  type Annotation,
  type AreaNoteAnnotation,
  type BookmarkAnnotation,
  type Document,
  type EpubDoc,
  type HighlightAnnotation,
  type InkAnnotation,
  isAreaNoteAnnotation,
  isBookmarkAnnotation,
  isEPUBLocation,
  isHighlightAnnotation,
  isInkAnnotation,
  isPDFLocation,
  isValidHighlight,
  isValidQuadPoints,
  isValidRect,
  type LibraryEntry,
  type PdfDoc,
  type QuadPoints,
  type Rect,
} from "../src/domain";
import { allAnnotations, annotationFixtures, libraryFixtures } from "../testing/fixtures";

describe("Library Fixtures (from fixtures.ts)", () => {
  it("should have valid PDF document fixture", () => {
    const pdf: PdfDoc = libraryFixtures.pdf as PdfDoc;
    expect(pdf.kind).toBe("pdf");
    expect(pdf.id).toBeDefined();
    expect(pdf.metadata.title).toBeDefined();
  });

  it("should have valid EPUB document fixture", () => {
    const epub: EpubDoc = libraryFixtures.epub as EpubDoc;
    expect(epub.kind).toBe("epub");
    expect(epub.id).toBeDefined();
  });

  it("should have valid minimal document fixture", () => {
    const entry: LibraryEntry = libraryFixtures.minimal;
    expect(entry.metadata.title).toBeDefined();
    expect(entry.metadata.lastOpenedAt).toBeDefined();
  });
});

describe("Annotation Fixtures (from fixtures.ts)", () => {
  it("should have all annotation types", () => {
    expect(annotationFixtures.highlights.withQuads.type).toBe("highlight");
    expect(annotationFixtures.areaNotes.basic.type).toBe("area-note");
    expect(annotationFixtures.ink.basic.type).toBe("ink");
    expect(annotationFixtures.bookmarks.pdf.type).toBe("bookmark");
  });

  it("should have valid allAnnotations array", () => {
    expect(allAnnotations.length).toBeGreaterThan(0);
    allAnnotations.forEach((annotation) => {
      expect(annotation.id).toBeDefined();
      expect(annotation.type).toBeDefined();
    });
  });
});

describe("Domain Model Fixtures", () => {
  describe("Document fixtures", () => {
    it("should create a valid PDF document", () => {
      const pdfDoc: Document = {
        id: "doc-001",
        kind: "pdf",
        source: { type: "tauri-path", path: "/Users/test/Documents/sample.pdf" },
        metadata: {
          title: "Sample PDF Document",
          authors: ["John Doe", "Jane Smith"],
          cover: "data:image/png;base64,iVBORw0KG...",
          lastOpenedAt: "2025-01-15T10:30:00Z",
          pageCount: 42,
          fileSize: 1024000,
          tags: ["research", "AI"],
        },
      };

      expect(pdfDoc.id).toBe("doc-001");
      expect(pdfDoc.kind).toBe("pdf");
      expect(pdfDoc.metadata.authors).toHaveLength(2);
    });

    it("should create a valid EPUB document", () => {
      const epubDoc: Document = {
        id: "doc-002",
        kind: "epub",
        source: { type: "file-handle", handle: "file-handle-abc123" },
        metadata: {
          title: "Digital Book",
          authors: ["Author Name"],
          lastOpenedAt: "2025-01-15T11:00:00Z",
          pageCount: 15,
          tags: ["fiction"],
        },
      };

      expect(epubDoc.kind).toBe("epub");
      expect(epubDoc.source.type).toBe("file-handle");
    });
  });

  describe("Highlight annotation fixtures", () => {
    it("should create a highlight with quadPoints", () => {
      const highlight: HighlightAnnotation = {
        id: "hl-001",
        type: "highlight",
        docId: "doc-001",
        page: 5,
        quadPoints: [[{ x: 100, y: 200 }, { x: 300, y: 200 }, { x: 300, y: 220 }, { x: 100, y: 220 }], [
          { x: 100, y: 180 },
          { x: 250, y: 180 },
          { x: 250, y: 200 },
          { x: 100, y: 200 },
        ]],
        color: "#ffff00",
        quotedText: "This is the selected text that was highlighted.",
        createdAt: "2025-01-15T10:35:00Z",
        updatedAt: "2025-01-15T10:35:00Z",
      };

      expect(highlight.type).toBe("highlight");
      expect(highlight.quadPoints).toHaveLength(2);
      expect(highlight.quotedText).toBeTruthy();
      expect(isValidHighlight(highlight)).toBe(true);
    });

    it("should create a highlight with rects (fallback)", () => {
      const highlight: HighlightAnnotation = {
        id: "hl-002",
        type: "highlight",
        docId: "doc-001",
        page: 3,
        rects: [{ x1: 50, y1: 100, x2: 200, y2: 120 }, { x1: 50, y1: 120, x2: 180, y2: 140 }],
        color: "rgba(255, 255, 0, 0.3)",
        createdAt: "2025-01-15T10:40:00Z",
        updatedAt: "2025-01-15T10:40:00Z",
      };

      expect(highlight.rects).toHaveLength(2);
      expect(isValidHighlight(highlight)).toBe(true);
    });

    it("should create a highlight with linked note", () => {
      const highlight: HighlightAnnotation = {
        id: "hl-003",
        type: "highlight",
        docId: "doc-001",
        page: 10,
        quadPoints: [[{ x: 100, y: 300 }, { x: 400, y: 300 }, { x: 400, y: 320 }, { x: 100, y: 320 }]],
        color: "#ff6b6b",
        quotedText: "Important passage to remember.",
        noteId: "note-001",
        createdAt: "2025-01-15T10:45:00Z",
        updatedAt: "2025-01-15T10:45:00Z",
      };

      expect(highlight.noteId).toBe("note-001");
    });
  });

  describe("Area note annotation fixtures", () => {
    it("should create an area note annotation", () => {
      const areaNoteAnnotation: AreaNoteAnnotation = {
        id: "an-001",
        type: "area-note",
        docId: "doc-001",
        page: 7,
        rect: { x1: 100, y1: 200, x2: 300, y2: 400 },
        noteId: "note-002",
        color: "#3498db",
        createdAt: "2025-01-15T10:50:00Z",
        updatedAt: "2025-01-15T10:50:00Z",
      };

      expect(areaNoteAnnotation.type).toBe("area-note");
      expect(areaNoteAnnotation.noteId).toBe("note-002");
      expect(isValidRect(areaNoteAnnotation.rect)).toBe(true);
    });
  });

  describe("Ink annotation fixtures", () => {
    it("should create an ink annotation with multiple strokes", () => {
      const inkAnnotation: InkAnnotation = {
        id: "ink-001",
        type: "ink",
        docId: "doc-001",
        page: 12,
        strokes: [{
          points: [{ x: 100, y: 100 }, { x: 105, y: 102 }, { x: 110, y: 105 }, { x: 115, y: 110 }],
          width: 2.0,
        }, { points: [{ x: 200, y: 200 }, { x: 205, y: 205 }, { x: 210, y: 210 }], width: 1.5 }],
        color: "#000000",
        createdAt: "2025-01-15T11:00:00Z",
        updatedAt: "2025-01-15T11:00:00Z",
      };

      expect(inkAnnotation.type).toBe("ink");
      expect(inkAnnotation.strokes).toHaveLength(2);
      expect(inkAnnotation.strokes[0].points).toHaveLength(4);
    });
  });

  describe("Bookmark annotation fixtures", () => {
    it("should create a PDF bookmark", () => {
      const pdfBookmark: BookmarkAnnotation = {
        id: "bm-001",
        type: "bookmark",
        docId: "doc-001",
        location: { type: "pdf", page: 15, point: { x: 100, y: 500 } },
        label: "Chapter 3: Important Section",
        createdAt: "2025-01-15T11:05:00Z",
        updatedAt: "2025-01-15T11:05:00Z",
      };

      expect(pdfBookmark.type).toBe("bookmark");
      expect(isPDFLocation(pdfBookmark.location)).toBe(true);
      if (isPDFLocation(pdfBookmark.location)) {
        expect(pdfBookmark.location.page).toBe(15);
      }
    });

    it("should create an EPUB bookmark", () => {
      const epubBookmark: BookmarkAnnotation = {
        id: "bm-002",
        type: "bookmark",
        docId: "doc-002",
        location: { type: "epub", cfi: "/6/4[chap01ref]!/4/2/2[page001]/1:0" },
        label: "Interesting quote",
        createdAt: "2025-01-15T11:10:00Z",
        updatedAt: "2025-01-15T11:10:00Z",
      };

      expect(epubBookmark.type).toBe("bookmark");
      expect(isEPUBLocation(epubBookmark.location)).toBe(true);
      if (isEPUBLocation(epubBookmark.location)) {
        expect(epubBookmark.location.cfi).toContain("chap01ref");
      }
    });
  });
});

describe("Invariant Validation", () => {
  describe("isValidRect", () => {
    it("should validate correct rect ordering", () => {
      const validRect: Rect = { x1: 10, y1: 20, x2: 100, y2: 200 };
      expect(isValidRect(validRect)).toBe(true);
    });

    it("should reject rect with x1 > x2", () => {
      const invalidRect: Rect = { x1: 100, y1: 20, x2: 10, y2: 200 };
      expect(isValidRect(invalidRect)).toBe(false);
    });

    it("should reject rect with y1 > y2", () => {
      const invalidRect: Rect = { x1: 10, y1: 200, x2: 100, y2: 20 };
      expect(isValidRect(invalidRect)).toBe(false);
    });

    it("should accept rect with equal coordinates (zero-width/height)", () => {
      const zeroRect: Rect = { x1: 50, y1: 50, x2: 50, y2: 50 };
      expect(isValidRect(zeroRect)).toBe(true);
    });
  });

  describe("isValidQuadPoints", () => {
    it("should validate quad with exactly 4 points", () => {
      const validQuad: QuadPoints = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 20 }, { x: 0, y: 20 }];
      expect(isValidQuadPoints(validQuad)).toBe(true);
    });

    it("should reject quad with wrong number of points", () => {
      const invalidQuad = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 20 }] as unknown as QuadPoints;
      expect(isValidQuadPoints(invalidQuad)).toBe(false);
    });
  });

  describe("isValidHighlight", () => {
    it("should validate highlight with quadPoints", () => {
      const highlight: HighlightAnnotation = {
        id: "test",
        type: "highlight",
        docId: "doc-001",
        page: 1,
        quadPoints: [[{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 20 }, { x: 0, y: 20 }]],
        color: "#ffff00",
        createdAt: "2025-01-15T12:00:00Z",
        updatedAt: "2025-01-15T12:00:00Z",
      };
      expect(isValidHighlight(highlight)).toBe(true);
    });

    it("should validate highlight with rects", () => {
      const highlight: HighlightAnnotation = {
        id: "test",
        type: "highlight",
        docId: "doc-001",
        page: 1,
        rects: [{ x1: 0, y1: 0, x2: 100, y2: 20 }],
        color: "#ffff00",
        createdAt: "2025-01-15T12:00:00Z",
        updatedAt: "2025-01-15T12:00:00Z",
      };
      expect(isValidHighlight(highlight)).toBe(true);
    });

    it("should reject highlight without quadPoints or rects", () => {
      const highlight: HighlightAnnotation = {
        id: "test",
        type: "highlight",
        docId: "doc-001",
        page: 1,
        color: "#ffff00",
        createdAt: "2025-01-15T12:00:00Z",
        updatedAt: "2025-01-15T12:00:00Z",
      };
      expect(isValidHighlight(highlight)).toBe(false);
    });

    it("should reject highlight with empty arrays", () => {
      const highlight: HighlightAnnotation = {
        id: "test",
        type: "highlight",
        docId: "doc-001",
        page: 1,
        quadPoints: [],
        rects: [],
        color: "#ffff00",
        createdAt: "2025-01-15T12:00:00Z",
        updatedAt: "2025-01-15T12:00:00Z",
      };
      expect(isValidHighlight(highlight)).toBe(false);
    });
  });
});

describe("Type Guards", () => {
  const annotations: Annotation[] = [{
    id: "hl-001",
    type: "highlight",
    docId: "doc-001",
    page: 1,
    rects: [{ x1: 0, y1: 0, x2: 100, y2: 20 }],
    color: "#ffff00",
    createdAt: "2025-01-15T12:00:00Z",
    updatedAt: "2025-01-15T12:00:00Z",
  }, {
    id: "an-001",
    type: "area-note",
    docId: "doc-001",
    page: 2,
    rect: { x1: 0, y1: 0, x2: 100, y2: 100 },
    noteId: "note-001",
    createdAt: "2025-01-15T12:00:00Z",
    updatedAt: "2025-01-15T12:00:00Z",
  }, {
    id: "ink-001",
    type: "ink",
    docId: "doc-001",
    page: 3,
    strokes: [{ points: [{ x: 0, y: 0 }] }],
    color: "#000000",
    createdAt: "2025-01-15T12:00:00Z",
    updatedAt: "2025-01-15T12:00:00Z",
  }, {
    id: "bm-001",
    type: "bookmark",
    docId: "doc-001",
    location: { type: "pdf", page: 4 },
    createdAt: "2025-01-15T12:00:00Z",
    updatedAt: "2025-01-15T12:00:00Z",
  }];

  it("should correctly identify highlight annotations", () => {
    const highlights = annotations.filter(isHighlightAnnotation);
    expect(highlights).toHaveLength(1);
    expect(highlights[0].id).toBe("hl-001");
  });

  it("should correctly identify area note annotations", () => {
    const areaNotes = annotations.filter(isAreaNoteAnnotation);
    expect(areaNotes).toHaveLength(1);
    expect(areaNotes[0].id).toBe("an-001");
  });

  it("should correctly identify ink annotations", () => {
    const inks = annotations.filter(isInkAnnotation);
    expect(inks).toHaveLength(1);
    expect(inks[0].id).toBe("ink-001");
  });

  it("should correctly identify bookmark annotations", () => {
    const bookmarks = annotations.filter(isBookmarkAnnotation);
    expect(bookmarks).toHaveLength(1);
    expect(bookmarks[0].id).toBe("bm-001");
  });

  it("should narrow types correctly", () => {
    const annotation = annotations[0];
    if (isHighlightAnnotation(annotation)) {
      expect(annotation.color).toBeDefined();
      expect(annotation.page).toBeDefined();
    }
  });

  it("should distinguish PDF and EPUB locations", () => {
    const pdfBookmark: BookmarkAnnotation = {
      id: "bm-pdf",
      type: "bookmark",
      docId: "doc-001",
      location: { type: "pdf", page: 5 },
      createdAt: "2025-01-15T12:00:00Z",
      updatedAt: "2025-01-15T12:00:00Z",
    };

    const epubBookmark: BookmarkAnnotation = {
      id: "bm-epub",
      type: "bookmark",
      docId: "doc-002",
      location: { type: "epub", cfi: "/6/4[test]" },
      createdAt: "2025-01-15T12:00:00Z",
      updatedAt: "2025-01-15T12:00:00Z",
    };

    expect(isPDFLocation(pdfBookmark.location)).toBe(true);
    expect(isEPUBLocation(pdfBookmark.location)).toBe(false);

    expect(isPDFLocation(epubBookmark.location)).toBe(false);
    expect(isEPUBLocation(epubBookmark.location)).toBe(true);
  });
});

describe("JSON Serialization", () => {
  it("should serialize and deserialize documents correctly", () => {
    const original: Document = {
      id: "doc-serialize-test",
      kind: "pdf",
      source: { type: "tauri-path", path: "/test.pdf" },
      metadata: { title: "Test PDF", authors: ["Test Author"], lastOpenedAt: "2025-01-15T12:00:00Z" },
    };

    const json = JSON.stringify(original);
    const deserialized: Document = JSON.parse(json);

    expect(deserialized).toEqual(original);
  });

  it("should serialize and deserialize all annotation types", () => {
    const annotations: Annotation[] = [{
      id: "hl-serialize",
      type: "highlight",
      docId: "doc-001",
      page: 1,
      quadPoints: [[{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 20 }, { x: 0, y: 20 }]],
      color: "#ffff00",
      createdAt: "2025-01-15T12:00:00Z",
      updatedAt: "2025-01-15T12:00:00Z",
    }, {
      id: "an-serialize",
      type: "area-note",
      docId: "doc-001",
      page: 2,
      rect: { x1: 0, y1: 0, x2: 100, y2: 100 },
      noteId: "note-001",
      createdAt: "2025-01-15T12:00:00Z",
      updatedAt: "2025-01-15T12:00:00Z",
    }];

    const json = JSON.stringify(annotations);
    const deserialized: Annotation[] = JSON.parse(json);

    expect(deserialized).toEqual(annotations);
    expect(deserialized).toHaveLength(2);
  });
});
