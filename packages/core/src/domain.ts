/**
 * Core domain types for PDFStorm
 */

/**
 * Unique identifier for a document
 *
 * Format: uuid v4 for consistency and collision resistance
 */
export type DocId = string & { readonly __brand: "DocId" };

export function docId(s: string): DocId {
  return s as DocId;
}

/**
 * Supported document formats
 */
export type DocumentKind = "pdf" | "epub";

/**
 * Source reference for a document
 * - url: Remote document URL
 * - bytes: In-memory document bytes with optional metadata
 * - web-handle: Web File System Access API handle (opaque ID resolved by adapter)
 * - tauri-path: Desktop absolute file path (opaque path string)
 * - recent-ref: Reference to document in library index
 */
export type DocumentSource =
  | { type: "url"; url: string }
  | { type: "bytes"; bytes: Uint8Array; name?: string; mime?: string }
  | { type: "web-handle"; handleId: string }
  | { type: "tauri-path"; path: string }
  | { type: "recent-ref"; docId: string };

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
  /** OPFS backup storage reference (for web-handle sources) */
  backupStorageRef?: string;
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

/**
 * Type guards for DocumentSource variants
 */
export function isUrlSource(source: DocumentSource): source is { type: "url"; url: string } {
  return source.type === "url";
}

export function isBytesSource(
  source: DocumentSource,
): source is { type: "bytes"; bytes: Uint8Array; name?: string; mime?: string } {
  return source.type === "bytes";
}

export function isWebHandleSource(source: DocumentSource): source is { type: "web-handle"; handleId: string } {
  return source.type === "web-handle";
}

export function isTauriPathSource(source: DocumentSource): source is { type: "tauri-path"; path: string } {
  return source.type === "tauri-path";
}

export function isRecentRefSource(source: DocumentSource): source is { type: "recent-ref"; docId: string } {
  return source.type === "recent-ref";
}

/**
 * Validates a DocumentSource has exactly one source kind with required fields
 */
export function isValidDocumentSource(source: DocumentSource): boolean {
  switch (source.type) {
    case "url":
      return typeof source.url === "string" && source.url.length > 0;
    case "bytes":
      return source.bytes instanceof Uint8Array && source.bytes.length > 0;
    case "web-handle":
      return typeof source.handleId === "string" && source.handleId.length > 0;
    case "tauri-path":
      return typeof source.path === "string" && source.path.length > 0;
    case "recent-ref":
      return typeof source.docId === "string" && source.docId.length > 0;
    default:
      return false;
  }
}

export type PageDimensions = { width: number; height: number };

export const DEFAULT_PAGE_DIMENSION: Readonly<PageDimensions> = { width: 612, height: 792 };
