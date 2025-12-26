/**
 * Export annotations and notes to files
 *
 * This module provides functionality to export annotations and notes
 * in standard formats for portability and backup.
 */

import type { Annotation, Note } from "marginalia-core";
import { serializeNote } from "marginalia-core";

export interface ExportOptions {
  /**
   * Document title for the export
   */
  documentTitle?: string;

  /**
   * Document ID for filtering annotations
   */
  docId?: string;
}

export interface ExportResult {
  /**
   * Total number of notes exported
   */
  notesCount: number;

  /**
   * Total number of annotations exported
   */
  annotationsCount: number;

  /**
   * Blob containing the ZIP file with all exports
   */
  blob: Blob;
}

/**
 * Export notes and annotations as a ZIP file
 *
 * Creates a ZIP file containing:
 * - notes/ folder with .md files for each note
 * - annotations.json with structured annotation data
 */
export async function exportAnnotationsAndNotes(
  annotations: Annotation[],
  notes: Note[],
  options: ExportOptions = {},
): Promise<ExportResult> {
  const JSZip = (await import("jszip")).default;

  const zip = new JSZip();

  const filteredAnnotations = options.docId
    ? annotations.filter((ann) => {
      if ("docId" in ann) {
        return ann.docId === options.docId;
      }
      return false;
    })
    : annotations;

  const noteIds = new Set<string>();
  for (const ann of filteredAnnotations) {
    if ("noteId" in ann && ann.noteId) {
      noteIds.add(ann.noteId);
    }
  }

  const filteredNotes = options.docId ? notes.filter((note) => noteIds.has(note.frontmatter.id)) : notes;

  const notesFolder = zip.folder("notes");
  if (!notesFolder) {
    throw new Error("Failed to create notes folder in ZIP");
  }

  for (const note of filteredNotes) {
    const markdown = serializeNote(note);
    const filename = `${sanitizeFilename(note.frontmatter.title || note.frontmatter.id)}.md`;
    notesFolder.file(filename, markdown);
  }

  const annotationsData = {
    version: "1.0",
    exportedAt: new Date().toISOString(),
    documentTitle: options.documentTitle,
    docId: options.docId,
    annotations: filteredAnnotations.map((ann) => ({ ...ann, createdAt: ann.createdAt, updatedAt: ann.updatedAt })),
    notes: filteredNotes.map((note) => ({
      frontmatter: {
        ...note.frontmatter,
        created_at: note.frontmatter.created_at,
        updated_at: note.frontmatter.updated_at,
      },
      body: note.body,
    })),
  };

  zip.file("annotations.json", JSON.stringify(annotationsData, null, 2));

  // Generate ZIP blob
  const blob = await zip.generateAsync({ type: "blob" });

  return { notesCount: filteredNotes.length, annotationsCount: filteredAnnotations.length, blob };
}

/**
 * Export just the notes as individual markdown files in a ZIP
 */
export async function exportNotes(notes: Note[]): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  for (const note of notes) {
    const markdown = serializeNote(note);
    const filename = `${sanitizeFilename(note.frontmatter.title || note.frontmatter.id)}.md`;
    zip.file(filename, markdown);
  }

  return await zip.generateAsync({ type: "blob" });
}

/**
 * Export annotations as JSON
 */
export function exportAnnotationsAsJSON(annotations: Annotation[]): Blob {
  const data = { version: "1.0", exportedAt: new Date().toISOString(), annotations };

  const json = JSON.stringify(data, null, 2);
  return new Blob([json], { type: "application/json" });
}

/**
 * Sanitize a string for use as a filename
 */
function sanitizeFilename(name: string): string {
  return name.replace(/[^a-z0-9_\-\.]/gi, "_").replace(/_{2,}/g, "_").replace(/^_+|_+$/g, "").slice(0, 200) || "note";
}

/**
 * Download a blob as a file
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
