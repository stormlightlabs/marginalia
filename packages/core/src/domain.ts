/**
 * Core domain types for PDFStorm
 */

/**
 * Unique identifier for a document
 *
 * Format: uuid v4 for consistency and collision resistance
 */
export type DocId = string;

/**
 * Supported document formats
 */
export type DocumentKind = "pdf" | "epub";

/**
 * Source reference for a document
 * - file-handle: Web File System Access API handle (serializable)
 * - tauri-path: Desktop absolute file path
 * - url: Remote document URL (for future web support)
 */
export type DocumentSource = { type: "file-handle"; handle: string } | { type: "tauri-path"; path: string } | {
  type: "url";
  url: string;
};

/**
 * Document metadata
 */
export interface DocumentMetadata {
  /** Document title (from PDF metadata or filename) */
  title: string;
  /** List of authors */
  authors: string[];
  /** Cover image URL or data URI (optional) */
  cover?: string;
  /** ISO 8601 timestamp of last access */
  lastOpenedAt: string;
  /** Total page count (PDF) or chapter count (EPUB) */
  pageCount?: number;
  /** File size in bytes */
  fileSize?: number;
  /** Creation date (from file metadata) */
  createdAt?: string;
  /** Custom tags for organization */
  tags?: string[];
}

/**
 * Complete document entry in the library
 */
export type Document = { id: DocId; kind: DocumentKind; source: DocumentSource; metadata: DocumentMetadata };

/**
 * PDF document (explicit type for clarity)
 */
export type PdfDoc = Document & { kind: "pdf" };

/**
 * EPUB document (explicit type for clarity)
 */
export type EpubDoc = Document & { kind: "epub" };

/**
 * Library entry (alias for Document)
 * Represents a document stored in the user's library
 */
export type LibraryEntry = Document;

/**
 * Point in PDF page coordinates (origin: bottom-left)
 */
export type Point = { x: number; y: number };

/**
 * Rectangle in PDF page coordinates
 * Invariant: x1 <= x2 && y1 <= y2
 */
export type Rect = { x1: number; y1: number; x2: number; y2: number };

/**
 * Quadrilateral (for text selection that may not be rectangular)
 * Points in counter-clockwise order: [bottom-left, bottom-right, top-right, top-left]
 */
export type QuadPoints = [Point, Point, Point, Point];

/**
 * Color representation (CSS-compatible)
 *
 * e.g., "#ff0000", "rgba(255,0,0,0.5)"
 */
export type Color = string;

/**
 * PDF location: page number + optional point
 */
export type PDFLocation = { type: "pdf"; page: number; point?: Point };

/**
 * EPUB location: EPUB CFI (Canonical Fragment Identifier)
 */
export type EPUBLocation = { type: "epub"; cfi: string };

/**
 * Generic document location
 */
export type DocumentLocation = PDFLocation | EPUBLocation;

/**
 * Base annotation fields
 */
export interface AnnotationBase {
  /** Unique annotation ID */
  id: string;
  /** Document this annotation belongs to */
  docId: DocId;
  /** ISO 8601 creation timestamp */
  createdAt: string;
  /** ISO 8601 last modified timestamp */
  updatedAt: string;
}

/**
 * Highlight annotation
 * Stores text selection as either:
 * - quadPoints: for precise text selection (preferred)
 * - rects: fallback for area-based highlights
 */
export interface HighlightAnnotation extends AnnotationBase {
  type: "highlight";
  /** Page number (0-indexed) */
  page: number;
  /** Precise text selection quads (preferred) */
  quadPoints?: QuadPoints[];
  /** Rectangular regions (fallback) */
  rects?: Rect[];
  /** Highlight color */
  color: Color;
  /** Original selected text (for search/display) */
  quotedText?: string;
  /** Optional note ID linking to extended commentary */
  noteId?: string;
}

/**
 * Area note annotation
 * User draws a rectangle and attaches a note
 */
export interface AreaNoteAnnotation extends AnnotationBase {
  type: "area-note";
  /** Page number (0-indexed) */
  page: number;
  /** Rectangular region */
  rect: Rect;
  /** Associated note ID (always present for area notes) */
  noteId: string;
  /** Optional color for the area outline */
  color?: Color;
}

/**
 * Ink stroke (freehand drawing)
 */
export interface InkStroke {
  /** Sequence of points forming the stroke */
  points: Point[];
  /** Stroke width in PDF units */
  width?: number;
}

/**
 * Ink annotation (freehand drawing)
 */
export interface InkAnnotation extends AnnotationBase {
  type: "ink";
  /** Page number (0-indexed) */
  page: number;
  /** Collection of strokes */
  strokes: InkStroke[];
  /** Ink color */
  color: Color;
}

/**
 * Bookmark annotation
 * Marks a specific location for quick navigation
 */
export interface BookmarkAnnotation extends AnnotationBase {
  type: "bookmark";
  /** Document location (PDF page+point or EPUB CFI) */
  location: DocumentLocation;
  /** User-provided label */
  label?: string;
}

/**
 * Union of all annotation types
 */
export type Annotation = HighlightAnnotation | AreaNoteAnnotation | InkAnnotation | BookmarkAnnotation;

/**
 * Validates a Rect has proper ordering
 */
export function isValidRect(rect: Rect): boolean {
  return rect.x1 <= rect.x2 && rect.y1 <= rect.y2;
}

/**
 * Validates a highlight has either quadPoints or rects
 */
export function isValidHighlight(highlight: HighlightAnnotation): boolean {
  return ((highlight.quadPoints !== undefined && highlight.quadPoints.length > 0)
    || (highlight.rects !== undefined && highlight.rects.length > 0));
}

/**
 * Validates a quad has exactly 4 points
 */
export function isValidQuadPoints(quad: QuadPoints): boolean {
  return quad.length === 4;
}

export function isHighlightAnnotation(annotation: Annotation): annotation is HighlightAnnotation {
  return annotation.type === "highlight";
}

export function isAreaNoteAnnotation(annotation: Annotation): annotation is AreaNoteAnnotation {
  return annotation.type === "area-note";
}

export function isInkAnnotation(annotation: Annotation): annotation is InkAnnotation {
  return annotation.type === "ink";
}

export function isBookmarkAnnotation(annotation: Annotation): annotation is BookmarkAnnotation {
  return annotation.type === "bookmark";
}

export function isPDFLocation(location: DocumentLocation): location is PDFLocation {
  return location.type === "pdf";
}

export function isEPUBLocation(location: DocumentLocation): location is EPUBLocation {
  return location.type === "epub";
}
