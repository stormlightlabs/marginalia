/**
 * Test fixtures for PDFStorm domain model
 *
 * Organized fixture sets for:
 * - Library entries (PDF and EPUB documents)
 * - Annotations (Highlight, AreaNote, Ink, Bookmark)
 * - Notes (Markdown files with frontmatter)
 */

import type {
  Annotation,
  AreaNoteAnnotation,
  BookmarkAnnotation,
  Document,
  HighlightAnnotation,
  InkAnnotation,
} from "../src/domain";
import type { Note } from "../src/markdown";

/**
 * Sample PDF document in library
 */
export const pdfDocument: Document = {
  id: "doc-pdf-001",
  kind: "pdf",
  source: { type: "tauri-path", path: "/Users/test/Documents/research-paper.pdf" },
  metadata: {
    title: "A Survey of Deep Learning Techniques",
    authors: ["John Smith", "Jane Doe"],
    cover:
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    lastOpenedAt: "2025-01-20T14:30:00Z",
    pageCount: 42,
    fileSize: 2048000,
    createdAt: "2024-06-15T08:00:00Z",
    tags: ["research", "machine-learning", "ai"],
  },
};

/**
 * Sample EPUB document in library
 */
export const epubDocument: Document = {
  id: "doc-epub-001",
  kind: "epub",
  source: { type: "file-handle", handle: "file-handle-xyz789" },
  metadata: {
    title: "The Art of Programming",
    authors: ["Robert C. Martin"],
    lastOpenedAt: "2025-01-19T09:15:00Z",
    pageCount: 18,
    fileSize: 512000,
    tags: ["programming", "software-engineering"],
  },
};

/**
 * PDF document with minimal metadata
 */
export const minimalPdfDocument: Document = {
  id: "doc-pdf-minimal",
  kind: "pdf",
  source: { type: "tauri-path", path: "/tmp/untitled.pdf" },
  metadata: { title: "untitled.pdf", authors: [], lastOpenedAt: "2025-01-15T12:00:00Z" },
};

/**
 * Collection of library fixtures
 */
export const libraryFixtures = { pdf: pdfDocument, epub: epubDocument, minimal: minimalPdfDocument };

/**
 * Highlight annotation with quad points (precise text selection)
 */
export const highlightWithQuads: HighlightAnnotation = {
  id: "hl-001",
  type: "highlight",
  docId: "doc-pdf-001",
  page: 5,
  quadPoints: [[{ x: 100.5, y: 200.3 }, { x: 450.8, y: 200.3 }, { x: 450.8, y: 220.9 }, { x: 100.5, y: 220.9 }], [
    { x: 100.5, y: 180.1 },
    { x: 320.4, y: 180.1 },
    { x: 320.4, y: 200.3 },
    { x: 100.5, y: 200.3 },
  ]],
  color: "#ffeb3b",
  quotedText: "This is the highlighted text that spans multiple lines in the PDF document.",
  createdAt: "2025-01-20T14:35:00Z",
  updatedAt: "2025-01-20T14:35:00Z",
};

/**
 * Highlight annotation with rects (fallback for area-based selection)
 */
export const highlightWithRects: HighlightAnnotation = {
  id: "hl-002",
  type: "highlight",
  docId: "doc-pdf-001",
  page: 8,
  rects: [{ x1: 50.0, y1: 300.0, x2: 500.0, y2: 320.0 }, { x1: 50.0, y1: 280.0, x2: 480.0, y2: 300.0 }],
  color: "rgba(255, 235, 59, 0.4)",
  createdAt: "2025-01-20T14:40:00Z",
  updatedAt: "2025-01-20T14:40:00Z",
};

/**
 * Highlight with linked note
 */
export const highlightWithNote: HighlightAnnotation = {
  id: "hl-003",
  type: "highlight",
  docId: "doc-pdf-001",
  page: 12,
  quadPoints: [[{ x: 120.0, y: 400.0 }, { x: 480.0, y: 400.0 }, { x: 480.0, y: 420.0 }, { x: 120.0, y: 420.0 }]],
  color: "#4caf50",
  quotedText: "Key insight about neural network architectures.",
  noteId: "note-001",
  createdAt: "2025-01-20T15:00:00Z",
  updatedAt: "2025-01-20T15:00:00Z",
};

/**
 * Area note annotation (rectangular region with note)
 */
export const areaNoteAnnotation: AreaNoteAnnotation = {
  id: "area-001",
  type: "area-note",
  docId: "doc-pdf-001",
  page: 15,
  rect: { x1: 100.0, y1: 200.0, x2: 400.0, y2: 500.0 },
  noteId: "note-002",
  color: "#2196f3",
  createdAt: "2025-01-20T15:15:00Z",
  updatedAt: "2025-01-20T15:15:00Z",
};

/**
 * Ink annotation (freehand drawing)
 */
export const inkAnnotation: InkAnnotation = {
  id: "ink-001",
  type: "ink",
  docId: "doc-pdf-001",
  page: 20,
  strokes: [{
    points: [{ x: 100.0, y: 100.0 }, { x: 105.5, y: 103.2 }, { x: 112.3, y: 108.7 }, { x: 120.0, y: 115.0 }, {
      x: 128.5,
      y: 122.3,
    }],
    width: 2.0,
  }, { points: [{ x: 200.0, y: 200.0 }, { x: 210.0, y: 210.0 }, { x: 220.0, y: 220.0 }], width: 1.5 }],
  color: "#f44336",
  createdAt: "2025-01-20T15:30:00Z",
  updatedAt: "2025-01-20T15:30:00Z",
};

/**
 * PDF bookmark
 */
export const pdfBookmark: BookmarkAnnotation = {
  id: "bm-001",
  type: "bookmark",
  docId: "doc-pdf-001",
  location: { type: "pdf", page: 25, point: { x: 100.0, y: 700.0 } },
  label: "Chapter 5: Advanced Topics",
  createdAt: "2025-01-20T15:45:00Z",
  updatedAt: "2025-01-20T15:45:00Z",
};

/**
 * EPUB bookmark (using CFI)
 */
export const epubBookmark: BookmarkAnnotation = {
  id: "bm-002",
  type: "bookmark",
  docId: "doc-epub-001",
  location: { type: "epub", cfi: "/6/4[chap05ref]!/4/2/48/1:125" },
  label: "Interesting quote about clean code",
  createdAt: "2025-01-20T16:00:00Z",
  updatedAt: "2025-01-20T16:00:00Z",
};

/**
 * Collection of annotation fixtures
 */
export const annotationFixtures = {
  highlights: { withQuads: highlightWithQuads, withRects: highlightWithRects, withNote: highlightWithNote },
  areaNotes: { basic: areaNoteAnnotation },
  ink: { basic: inkAnnotation },
  bookmarks: { pdf: pdfBookmark, epub: epubBookmark },
};

/**
 * All annotations as a flat array
 */
export const allAnnotations: Annotation[] = [
  highlightWithQuads,
  highlightWithRects,
  highlightWithNote,
  areaNoteAnnotation,
  inkAnnotation,
  pdfBookmark,
  epubBookmark,
];

/**
 * Simple note with no links or anchors
 */
export const simpleNote: Note = {
  frontmatter: {
    id: "note-simple-001",
    created_at: "2025-01-20T10:00:00Z",
    updated_at: "2025-01-20T10:00:00Z",
    links: [],
    anchors: [],
  },
  body: `# My First Note

This is a simple note with just text content.

- List item 1
- List item 2

Some **bold** and *italic* text.`,
};

/**
 * Raw markdown for simple note
 */
export const simpleNoteMarkdown = `---
id: note-simple-001
created_at: 2025-01-20T10:00:00Z
updated_at: 2025-01-20T10:00:00Z
links: []
anchors: []
---

# My First Note

This is a simple note with just text content.

- List item 1
- List item 2

Some **bold** and *italic* text.`;

/**
 * Note with links to other notes
 */
export const noteWithLinks: Note = {
  frontmatter: {
    id: "note-links-001",
    created_at: "2025-01-20T11:00:00Z",
    updated_at: "2025-01-20T11:30:00Z",
    title: "Research Summary",
    links: ["note-ref-001", "note-ref-002", "note-ref-003"],
    anchors: [],
    tags: ["research", "summary"],
  },
  body: `# Research Summary

This note synthesizes insights from multiple sources:

- Background context: [[note-ref-001]]
- Related work: [[note-ref-002]]
- Follow-up research: [[note-ref-003]]

## Key Findings

The synthesis reveals several important patterns...`,
};

/**
 * Note anchored to PDF location
 */
export const pdfAnchoredNote: Note = {
  frontmatter: {
    id: "note-001",
    created_at: "2025-01-20T15:00:00Z",
    updated_at: "2025-01-20T15:00:00Z",
    title: "Important Finding from Paper",
    links: [],
    anchors: [{ docId: "doc-pdf-001", page: 12, rect: { x1: 120.0, y1: 400.0, x2: 480.0, y2: 420.0 } }],
    tags: ["research", "neural-networks"],
  },
  body: `# Important Finding from Paper

> "Key insight about neural network architectures."

## Analysis

This passage on page 13 introduces a novel approach to...

The implications are significant because...`,
};

/**
 * Note anchored to EPUB location
 */
export const epubAnchoredNote: Note = {
  frontmatter: {
    id: "note-epub-001",
    created_at: "2025-01-20T16:00:00Z",
    updated_at: "2025-01-20T16:00:00Z",
    title: "Memorable Passage",
    links: [],
    anchors: [{ docId: "doc-epub-001", epubCfi: "/6/4[chap05ref]!/4/2/48/1:125" }],
    tags: ["programming", "philosophy"],
  },
  body: `# Memorable Passage

This quote from Chapter 5 really resonated:

> Clean code is simple and direct.

It captures the essence of good software design.`,
};

/**
 * Complex note with multiple anchors and links
 */
export const complexNote: Note = {
  frontmatter: {
    id: "note-complex-001",
    created_at: "2025-01-20T17:00:00Z",
    updated_at: "2025-01-20T17:30:00Z",
    title: "Comparative Analysis: Two Approaches",
    links: ["note-paper-a", "note-paper-b"],
    anchors: [{ docId: "doc-pdf-001", page: 5, rect: { x1: 100.5, y1: 200.3, x2: 450.8, y2: 220.9 } }, {
      docId: "doc-pdf-002",
      page: 8,
      rect: { x1: 75.0, y1: 300.0, x2: 525.0, y2: 350.0 },
    }],
    tags: ["analysis", "comparison", "research"],
  },
  body: `# Comparative Analysis: Two Approaches

## Paper A: Traditional Method

[Anchored to doc-pdf-001, page 5]

The traditional approach emphasizes...

See also: [[note-paper-a]]

## Paper B: Novel Technique

[Anchored to doc-pdf-002, page 8]

The novel technique introduces...

See also: [[note-paper-b]]

## Synthesis

When we compare these approaches, several patterns emerge...`,
};

/**
 * Collection of note fixtures
 */
export const noteFixtures = {
  simple: simpleNote,
  withLinks: noteWithLinks,
  pdfAnchored: pdfAnchoredNote,
  epubAnchored: epubAnchoredNote,
  complex: complexNote,
};

/**
 * Markdown examples for roundtrip testing
 */
export const markdownExamples = { simple: simpleNoteMarkdown };

/**
 * Complete fixture set for comprehensive testing
 */
export const fixtures = {
  library: libraryFixtures,
  annotations: annotationFixtures,
  notes: noteFixtures,
  markdown: markdownExamples,
};

export default fixtures;
