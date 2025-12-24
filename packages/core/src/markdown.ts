/**
 * Markdown note schema and parsing utilities
 */

import type { Root, Yaml } from "mdast";
import remarkFrontmatter from "remark-frontmatter";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import type { DocId, Rect } from "./domain";

/**
 * Unique identifier for a note
 */
export type NoteId = string;

/**
 * Anchor linking a note to a specific location in a document
 */
export interface NoteAnchor {
  /** Document ID this anchor references */
  docId: DocId;
  /** PDF page number (0-indexed, optional for PDF) */
  page?: number;
  /** PDF rectangular region (optional) */
  rect?: Rect;
  /** EPUB CFI location (optional for EPUB) */
  epubCfi?: string;
}

/**
 * YAML frontmatter schema for notes
 * This is the structured metadata at the top of each note file
 */
export interface NoteFrontmatter {
  /** Unique note ID (matches filename) */
  id: NoteId;
  /** ISO 8601 creation timestamp */
  created_at: string;
  /** ISO 8601 last update timestamp */
  updated_at: string;
  /** List of linked note IDs (for bidirectional links) */
  links: NoteId[];
  /** List of document anchors (locations this note references) */
  anchors: NoteAnchor[];
  /** Optional note title (derived from first heading or explicit) */
  title?: string;
  /** Optional tags for categorization */
  tags?: string[];
}

/**
 * Complete note structure (frontmatter + body)
 */
export interface Note {
  /** Structured metadata */
  frontmatter: NoteFrontmatter;
  /** User-authored Markdown content */
  body: string;
}

/**
 * Parsed note with both raw and structured data
 */
export interface ParsedNote extends Note {
  /** Raw markdown source (for round-trip preservation) */
  raw: string;
}

/**
 * Validates note frontmatter has all required fields
 */
export function isValidNoteFrontmatter(frontmatter: Partial<NoteFrontmatter>): frontmatter is NoteFrontmatter {
  return (typeof frontmatter.id === "string"
    && frontmatter.id.length > 0
    && typeof frontmatter.created_at === "string"
    && typeof frontmatter.updated_at === "string"
    && Array.isArray(frontmatter.links)
    && Array.isArray(frontmatter.anchors));
}

/**
 * Validates note anchor has at least docId
 */
export function isValidNoteAnchor(anchor: Partial<NoteAnchor>): anchor is NoteAnchor {
  return typeof anchor.docId === "string" && anchor.docId.length > 0;
}

/**
 * Validates a complete note
 */
export function isValidNote(note: Partial<Note>): note is Note {
  return (note.frontmatter !== undefined && isValidNoteFrontmatter(note.frontmatter) && typeof note.body === "string");
}

/**
 * Serializes frontmatter to YAML string
 */
export function serializeFrontmatter(frontmatter: NoteFrontmatter): string {
  const yaml = stringifyYaml(frontmatter);
  return `---\n${yaml.trim()}\n---`;
}

/**
 * Parses YAML frontmatter from a string
 */
export function parseFrontmatter(yaml: string): Partial<NoteFrontmatter> {
  try {
    const cleanYaml = yaml.replace(/^---\n?/, "").replace(/\n?---$/, "");
    const parsed = parseYaml(cleanYaml);
    return parsed as Partial<NoteFrontmatter>;
  } catch (error) {
    console.error("Failed to parse frontmatter YAML:", error);
    return {};
  }
}

/**
 * Serializes a complete note to markdown format
 */
export function serializeNote(note: Note): string {
  const frontmatter = serializeFrontmatter(note.frontmatter);
  return `${frontmatter}\n\n${note.body}`;
}

/**
 * Parses a complete note from markdown format using remark
 */
export function parseNote(markdown: string): ParsedNote | null {
  try {
    const processor = unified().use(remarkParse).use(remarkFrontmatter, ["yaml"]);
    const tree = processor.parse(markdown) as Root;
    const frontmatterNode = tree.children.find((node): node is Yaml => node.type === "yaml");

    if (!frontmatterNode) {
      return null;
    }

    const frontmatter = parseFrontmatter(frontmatterNode.value);

    if (!isValidNoteFrontmatter(frontmatter)) {
      return null;
    }

    for (const anchor of frontmatter.anchors) {
      if (!isValidNoteAnchor(anchor)) {
        console.error("Invalid anchor in note:", anchor);
        return null;
      }
    }

    const bodyNodes = tree.children.filter((node) => node.type !== "yaml");
    const bodyTree: Root = { type: "root", children: bodyNodes };

    const bodyProcessor = unified().use(remarkStringify, { bullet: "-", emphasis: "*", strong: "*", fences: true });

    const body = bodyProcessor.stringify(bodyTree).trim();

    return { frontmatter, body, raw: markdown };
  } catch (error) {
    console.error("Failed to parse note:", error);
    return null;
  }
}

/**
 * Creates a new note with default frontmatter
 */
export function createNote(
  id: NoteId,
  options: { title?: string; body?: string; links?: NoteId[]; anchors?: NoteAnchor[]; tags?: string[] } = {},
): Note {
  const now = new Date().toISOString();

  return {
    frontmatter: {
      id,
      created_at: now,
      updated_at: now,
      title: options.title,
      links: options.links || [],
      anchors: options.anchors || [],
      tags: options.tags,
    },
    body: options.body || "",
  };
}

/**
 * Updates a note's updated_at timestamp
 */
export function touchNote(note: Note): Note {
  return { ...note, frontmatter: { ...note.frontmatter, updated_at: new Date().toISOString() } };
}

/**
 * Adds a link to another note
 */
export function addNoteLink(note: Note, targetNoteId: NoteId): Note {
  if (note.frontmatter.links.includes(targetNoteId)) {
    return note;
  }

  return touchNote({ ...note, frontmatter: { ...note.frontmatter, links: [...note.frontmatter.links, targetNoteId] } });
}

/**
 * Removes a link to another note
 */
export function removeNoteLink(note: Note, targetNoteId: NoteId): Note {
  return touchNote({
    ...note,
    frontmatter: { ...note.frontmatter, links: note.frontmatter.links.filter((id) => id !== targetNoteId) },
  });
}

/**
 * Adds an anchor to a document location
 */
export function addNoteAnchor(note: Note, anchor: NoteAnchor): Note {
  return touchNote({ ...note, frontmatter: { ...note.frontmatter, anchors: [...note.frontmatter.anchors, anchor] } });
}

/**
 * Removes an anchor by index
 */
export function removeNoteAnchor(note: Note, anchorIndex: number): Note {
  return touchNote({
    ...note,
    frontmatter: { ...note.frontmatter, anchors: note.frontmatter.anchors.filter((_, i) => i !== anchorIndex) },
  });
}

/**
 * Generates a filename for a note
 */
export function noteIdToFilename(noteId: NoteId): string {
  return `${noteId}.md`;
}

/**
 * Extracts note ID from filename
 */
export function filenameToNoteId(filename: string): NoteId | null {
  const match = filename.match(/^(.+)\.md$/);
  return match ? match[1] : null;
}

/**
 * Generates a full path for a note in the vault
 */
export function getNoteFilePath(vaultPath: string, noteId: NoteId): string {
  return `${vaultPath}/notes/${noteIdToFilename(noteId)}`;
}
