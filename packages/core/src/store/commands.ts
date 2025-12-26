/**
 * Command model: Apply(command)->newState (pure)
 */

import type { Annotation, DocId, Document } from "../domain";
import type { Note, NoteId } from "../markdown";
import type { AppState, Job } from "./state";

/**
 * Base command interface
 */
export interface Command {
  /** Command type identifier */
  type: string;
  /** ISO 8601 timestamp when command was created */
  timestamp: string;
}

export interface AddDocumentCommand extends Command {
  type: "library/addDocument";
  document: Document;
}

export interface RemoveDocumentCommand extends Command {
  type: "library/removeDocument";
  docId: DocId;
}

export interface UpdateDocumentCommand extends Command {
  type: "library/updateDocument";
  docId: DocId;
  updates: Partial<Document>;
}

export interface OpenDocumentCommand extends Command {
  type: "viewer/openDocument";
  docId: DocId;
}

export interface CloseDocumentCommand extends Command {
  type: "viewer/closeDocument";
}

export interface SetPageCommand extends Command {
  type: "viewer/setPage";
  page: number;
}

export interface SetZoomCommand extends Command {
  type: "viewer/setZoom";
  zoom: number;
}

export interface SetRotationCommand extends Command {
  type: "viewer/setRotation";
  rotation: 0 | 90 | 180 | 270;
}

export interface ToggleSidebarCommand extends Command {
  type: "viewer/toggleSidebar";
}

export interface SelectAnnotationCommand extends Command {
  type: "viewer/selectAnnotation";
  annotationId: string | null;
}

export interface HoverAnnotationCommand extends Command {
  type: "viewer/hoverAnnotation";
  annotationId: string | null;
}

export interface ToggleAnnotationSelectionCommand extends Command {
  type: "viewer/toggleAnnotationSelection";
  annotationId: string;
}

export interface SetAnnotationSelectionCommand extends Command {
  type: "viewer/setAnnotationSelection";
  annotationIds: Set<string>;
}

export interface ClearAnnotationSelectionCommand extends Command {
  type: "viewer/clearAnnotationSelection";
}

export interface SetSidebarPanelCommand extends Command {
  type: "viewer/setSidebarPanel";
  panel: "annotations" | "notes";
}

export interface AddAnnotationCommand extends Command {
  type: "annotations/addAnnotation";
  annotation: Annotation;
}

export interface RemoveAnnotationCommand extends Command {
  type: "annotations/removeAnnotation";
  annotationId: string;
}

export interface UpdateAnnotationCommand extends Command {
  type: "annotations/updateAnnotation";
  annotationId: string;
  updates: Partial<Annotation>;
}

export interface BulkUpdateAnnotationsCommand extends Command {
  type: "annotations/bulkUpdateAnnotations";
  annotationIds: string[];
  updates: Partial<Annotation>;
}

export interface BulkRemoveAnnotationsCommand extends Command {
  type: "annotations/bulkRemoveAnnotations";
  annotationIds: string[];
}

export interface AddNoteCommand extends Command {
  type: "notes/addNote";
  note: Note;
}

export interface RemoveNoteCommand extends Command {
  type: "notes/removeNote";
  noteId: NoteId;
}

export interface UpdateNoteCommand extends Command {
  type: "notes/updateNote";
  noteId: NoteId;
  updates: Partial<Note>;
}

export interface AddJobCommand extends Command {
  type: "jobs/addJob";
  job: Job;
}

export interface UpdateJobCommand extends Command {
  type: "jobs/updateJob";
  jobId: string;
  updates: Partial<Job>;
}

export interface RemoveJobCommand extends Command {
  type: "jobs/removeJob";
  jobId: string;
}

export type AnyCommand =
  | AddDocumentCommand
  | RemoveDocumentCommand
  | UpdateDocumentCommand
  | OpenDocumentCommand
  | CloseDocumentCommand
  | SetPageCommand
  | SetZoomCommand
  | SetRotationCommand
  | ToggleSidebarCommand
  | SelectAnnotationCommand
  | HoverAnnotationCommand
  | ToggleAnnotationSelectionCommand
  | SetAnnotationSelectionCommand
  | ClearAnnotationSelectionCommand
  | SetSidebarPanelCommand
  | AddAnnotationCommand
  | RemoveAnnotationCommand
  | UpdateAnnotationCommand
  | BulkUpdateAnnotationsCommand
  | BulkRemoveAnnotationsCommand
  | AddNoteCommand
  | RemoveNoteCommand
  | UpdateNoteCommand
  | AddJobCommand
  | UpdateJobCommand
  | RemoveJobCommand;

/**
 * Applies a command to the state, returning a new state.
 * This is a pure function with no side effects.
 */
export function applyCommand(state: AppState, command: AnyCommand): AppState {
  switch (command.type) {
    case "library/addDocument":
      return applyAddDocument(state, command);
    case "library/removeDocument":
      return applyRemoveDocument(state, command);
    case "library/updateDocument":
      return applyUpdateDocument(state, command);

    case "viewer/openDocument":
      return applyOpenDocument(state, command);
    case "viewer/closeDocument":
      return applyCloseDocument(state, command);
    case "viewer/setPage":
      return applySetPage(state, command);
    case "viewer/setZoom":
      return applySetZoom(state, command);
    case "viewer/setRotation":
      return applySetRotation(state, command);
    case "viewer/toggleSidebar":
      return applyToggleSidebar(state, command);
    case "viewer/selectAnnotation":
      return applySelectAnnotation(state, command);
    case "viewer/hoverAnnotation":
      return applyHoverAnnotation(state, command);
    case "viewer/toggleAnnotationSelection":
      return applyToggleAnnotationSelection(state, command);
    case "viewer/setAnnotationSelection":
      return applySetAnnotationSelection(state, command);
    case "viewer/clearAnnotationSelection":
      return applyClearAnnotationSelection(state, command);
    case "viewer/setSidebarPanel":
      return applySetSidebarPanel(state, command);

    case "annotations/addAnnotation":
      return applyAddAnnotation(state, command);
    case "annotations/removeAnnotation":
      return applyRemoveAnnotation(state, command);
    case "annotations/updateAnnotation":
      return applyUpdateAnnotation(state, command);
    case "annotations/bulkUpdateAnnotations":
      return applyBulkUpdateAnnotations(state, command);
    case "annotations/bulkRemoveAnnotations":
      return applyBulkRemoveAnnotations(state, command);

    case "notes/addNote":
      return applyAddNote(state, command);
    case "notes/removeNote":
      return applyRemoveNote(state, command);
    case "notes/updateNote":
      return applyUpdateNote(state, command);

    case "jobs/addJob":
      return applyAddJob(state, command);
    case "jobs/updateJob":
      return applyUpdateJob(state, command);
    case "jobs/removeJob":
      return applyRemoveJob(state, command);

    default:
      return ((_: never) => state)(command);
  }
}

function applyAddDocument(state: AppState, command: AddDocumentCommand): AppState {
  const newDocuments = new Map(state.library.documents);
  newDocuments.set(command.document.id, command.document);

  return { ...state, library: { ...state.library, documents: newDocuments } };
}

function applyRemoveDocument(state: AppState, command: RemoveDocumentCommand): AppState {
  const newDocuments = new Map(state.library.documents);
  newDocuments.delete(command.docId);

  return { ...state, library: { ...state.library, documents: newDocuments } };
}

function applyUpdateDocument(state: AppState, command: UpdateDocumentCommand): AppState {
  const existing = state.library.documents.get(command.docId);
  if (!existing) return state;

  const newDocuments = new Map(state.library.documents);
  newDocuments.set(command.docId, { ...existing, ...command.updates });

  return { ...state, library: { ...state.library, documents: newDocuments } };
}

function applyOpenDocument(state: AppState, command: OpenDocumentCommand): AppState {
  return { ...state, viewer: { ...state.viewer, currentDocId: command.docId, currentPage: 0, zoom: 1.0, rotation: 0 } };
}

function applyCloseDocument(state: AppState, _command: CloseDocumentCommand): AppState {
  return { ...state, viewer: { ...state.viewer, currentDocId: null, currentPage: 0 } };
}

function applySetPage(state: AppState, command: SetPageCommand): AppState {
  return { ...state, viewer: { ...state.viewer, currentPage: command.page } };
}

function applySetZoom(state: AppState, command: SetZoomCommand): AppState {
  return { ...state, viewer: { ...state.viewer, zoom: command.zoom } };
}

function applySetRotation(state: AppState, command: SetRotationCommand): AppState {
  return { ...state, viewer: { ...state.viewer, rotation: command.rotation } };
}

function applyToggleSidebar(state: AppState, _command: ToggleSidebarCommand): AppState {
  return { ...state, viewer: { ...state.viewer, sidebarOpen: !state.viewer.sidebarOpen } };
}

function applySelectAnnotation(state: AppState, command: SelectAnnotationCommand): AppState {
  return { ...state, viewer: { ...state.viewer, selectedAnnotationId: command.annotationId } };
}

function applyHoverAnnotation(state: AppState, command: HoverAnnotationCommand): AppState {
  return { ...state, viewer: { ...state.viewer, hoveredAnnotationId: command.annotationId } };
}

function applyToggleAnnotationSelection(state: AppState, command: ToggleAnnotationSelectionCommand): AppState {
  const newSelectedIds = new Set(state.viewer.selectedAnnotationIds);
  if (newSelectedIds.has(command.annotationId)) {
    newSelectedIds.delete(command.annotationId);
  } else {
    newSelectedIds.add(command.annotationId);
  }
  return { ...state, viewer: { ...state.viewer, selectedAnnotationIds: newSelectedIds } };
}

function applySetAnnotationSelection(state: AppState, command: SetAnnotationSelectionCommand): AppState {
  return { ...state, viewer: { ...state.viewer, selectedAnnotationIds: new Set(command.annotationIds) } };
}

function applyClearAnnotationSelection(state: AppState, _command: ClearAnnotationSelectionCommand): AppState {
  return { ...state, viewer: { ...state.viewer, selectedAnnotationIds: new Set() } };
}

function applySetSidebarPanel(state: AppState, command: SetSidebarPanelCommand): AppState {
  return { ...state, viewer: { ...state.viewer, sidebarPanel: command.panel } };
}

function applyAddAnnotation(state: AppState, command: AddAnnotationCommand): AppState {
  const annotation = command.annotation;
  const newAnnotations = new Map(state.annotations.annotations);
  newAnnotations.set(annotation.id, annotation);

  const newByDocument = new Map(state.annotations.byDocument);
  const docAnnotations = new Set(newByDocument.get(annotation.docId) || []);
  docAnnotations.add(annotation.id);
  newByDocument.set(annotation.docId, docAnnotations);

  const newByPage = new Map(state.annotations.byPage);
  if ("page" in annotation && typeof annotation.page === "number") {
    const pageKey = `${annotation.docId}:${annotation.page}`;
    const pageAnnotations = new Set(newByPage.get(pageKey) || []);
    pageAnnotations.add(annotation.id);
    newByPage.set(pageKey, pageAnnotations);
  }

  return { ...state, annotations: { annotations: newAnnotations, byDocument: newByDocument, byPage: newByPage } };
}

function applyRemoveAnnotation(state: AppState, command: RemoveAnnotationCommand): AppState {
  const annotation = state.annotations.annotations.get(command.annotationId);
  if (!annotation) return state;

  const newAnnotations = new Map(state.annotations.annotations);
  newAnnotations.delete(command.annotationId);

  const newByDocument = new Map(state.annotations.byDocument);
  const docAnnotations = new Set(newByDocument.get(annotation.docId));
  docAnnotations.delete(command.annotationId);
  if (docAnnotations.size === 0) {
    newByDocument.delete(annotation.docId);
  } else {
    newByDocument.set(annotation.docId, docAnnotations);
  }

  const newByPage = new Map(state.annotations.byPage);
  if ("page" in annotation && typeof annotation.page === "number") {
    const pageKey = `${annotation.docId}:${annotation.page}`;
    const pageAnnotations = new Set(newByPage.get(pageKey));
    pageAnnotations.delete(command.annotationId);
    if (pageAnnotations.size === 0) {
      newByPage.delete(pageKey);
    } else {
      newByPage.set(pageKey, pageAnnotations);
    }
  }

  return { ...state, annotations: { annotations: newAnnotations, byDocument: newByDocument, byPage: newByPage } };
}

function applyUpdateAnnotation(state: AppState, command: UpdateAnnotationCommand): AppState {
  const existing = state.annotations.annotations.get(command.annotationId);
  if (!existing) return state;

  const newAnnotations = new Map(state.annotations.annotations);
  newAnnotations.set(command.annotationId, { ...existing, ...command.updates } as Annotation);

  return { ...state, annotations: { ...state.annotations, annotations: newAnnotations } };
}

function applyBulkUpdateAnnotations(state: AppState, command: BulkUpdateAnnotationsCommand): AppState {
  const newAnnotations = new Map(state.annotations.annotations);

  for (const annotationId of command.annotationIds) {
    const existing = state.annotations.annotations.get(annotationId);
    if (existing) {
      newAnnotations.set(annotationId, { ...existing, ...command.updates } as Annotation);
    }
  }

  return { ...state, annotations: { ...state.annotations, annotations: newAnnotations } };
}

function applyBulkRemoveAnnotations(state: AppState, command: BulkRemoveAnnotationsCommand): AppState {
  let currentState = state;

  for (const annotationId of command.annotationIds) {
    currentState = applyRemoveAnnotation(currentState, {
      type: "annotations/removeAnnotation",
      annotationId,
      timestamp: command.timestamp,
    });
  }

  return currentState;
}

function applyAddNote(state: AppState, command: AddNoteCommand): AppState {
  const note = command.note;
  const newNotes = new Map(state.notes.notes);
  newNotes.set(note.frontmatter.id, note);

  const newByDocument = new Map(state.notes.byDocument);
  for (const anchor of note.frontmatter.anchors) {
    const docNotes = new Set(newByDocument.get(anchor.docId) || []);
    docNotes.add(note.frontmatter.id);
    newByDocument.set(anchor.docId, docNotes);
  }

  const newByTag = new Map(state.notes.byTag);
  for (const tag of note.frontmatter.tags || []) {
    const tagNotes = new Set(newByTag.get(tag) || []);
    tagNotes.add(note.frontmatter.id);
    newByTag.set(tag, tagNotes);
  }

  return { ...state, notes: { notes: newNotes, byDocument: newByDocument, byTag: newByTag } };
}

function applyRemoveNote(state: AppState, command: RemoveNoteCommand): AppState {
  const note = state.notes.notes.get(command.noteId);
  if (!note) return state;

  const newNotes = new Map(state.notes.notes);
  newNotes.delete(command.noteId);

  const newByDocument = new Map(state.notes.byDocument);
  for (const anchor of note.frontmatter.anchors) {
    const docNotes = new Set(newByDocument.get(anchor.docId));
    docNotes.delete(command.noteId);
    if (docNotes.size === 0) {
      newByDocument.delete(anchor.docId);
    } else {
      newByDocument.set(anchor.docId, docNotes);
    }
  }

  const newByTag = new Map(state.notes.byTag);
  for (const tag of note.frontmatter.tags || []) {
    const tagNotes = new Set(newByTag.get(tag));
    tagNotes.delete(command.noteId);
    if (tagNotes.size === 0) {
      newByTag.delete(tag);
    } else {
      newByTag.set(tag, tagNotes);
    }
  }

  return { ...state, notes: { notes: newNotes, byDocument: newByDocument, byTag: newByTag } };
}

function applyUpdateNote(state: AppState, command: UpdateNoteCommand): AppState {
  const existing = state.notes.notes.get(command.noteId);
  if (!existing) return state;

  const stateAfterRemove = applyRemoveNote(state, {
    type: "notes/removeNote",
    timestamp: command.timestamp,
    noteId: command.noteId,
  });

  const updatedNote: Note = {
    ...existing,
    ...command.updates,
    frontmatter: { ...existing.frontmatter, ...(command.updates.frontmatter || {}) },
  };

  return applyAddNote(stateAfterRemove, { type: "notes/addNote", timestamp: command.timestamp, note: updatedNote });
}

function applyAddJob(state: AppState, command: AddJobCommand): AppState {
  const job = command.job;
  const newJobs = new Map(state.jobs.jobs);
  newJobs.set(job.id, job);

  const newActiveJobIds = new Set(state.jobs.activeJobIds);
  if (job.status === "pending" || job.status === "running") {
    newActiveJobIds.add(job.id);
  }

  return { ...state, jobs: { jobs: newJobs, activeJobIds: newActiveJobIds } };
}

function applyUpdateJob(state: AppState, command: UpdateJobCommand): AppState {
  const existing = state.jobs.jobs.get(command.jobId);
  if (!existing) return state;

  const updatedJob = { ...existing, ...command.updates };
  const newJobs = new Map(state.jobs.jobs);
  newJobs.set(command.jobId, updatedJob);

  const newActiveJobIds = new Set(state.jobs.activeJobIds);
  if (updatedJob.status === "completed" || updatedJob.status === "failed") {
    newActiveJobIds.delete(command.jobId);
  } else if (updatedJob.status === "pending" || updatedJob.status === "running") {
    newActiveJobIds.add(command.jobId);
  }

  return { ...state, jobs: { jobs: newJobs, activeJobIds: newActiveJobIds } };
}

function applyRemoveJob(state: AppState, command: RemoveJobCommand): AppState {
  const newJobs = new Map(state.jobs.jobs);
  newJobs.delete(command.jobId);

  const newActiveJobIds = new Set(state.jobs.activeJobIds);
  newActiveJobIds.delete(command.jobId);

  return { ...state, jobs: { jobs: newJobs, activeJobIds: newActiveJobIds } };
}

/**
 * Applies multiple commands in sequence, returning the final state.
 *
 * This enables deterministic replay: apply(commands, initialState) -> finalState
 */
export function applyCommands(state: AppState, commands: AnyCommand[]): AppState {
  return commands.reduce((currentState, command) => applyCommand(currentState, command), state);
}

/**
 * Creates a timestamp for a new command
 */
export function createTimestamp(): string {
  return new Date().toISOString();
}
