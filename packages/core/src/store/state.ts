import { createStore, type StoreApi } from "zustand/vanilla";
import type { Annotation, DocId, Document } from "../domain";
import type { Note, NoteId } from "../markdown";

/**
 * Library slice: manages the document collection
 */
export interface LibrarySlice {
  /** All documents in the library, keyed by DocId */
  documents: Map<DocId, Document>;
}

/**
 * Viewer slice: tracks currently open document and view state
 */
export interface ViewerSlice {
  /** Currently open document ID (null if none) */
  currentDocId: DocId | null;
  /** Current page number (0-indexed for PDF, chapter for EPUB) */
  currentPage: number;
  /** Zoom level (1.0 = 100%) */
  zoom: number;
  /** Rotation in degrees (0, 90, 180, 270) */
  rotation: 0 | 90 | 180 | 270;
  /** Sidebar visibility state */
  sidebarOpen: boolean;
  /** Active sidebar panel */
  sidebarPanel: "annotations" | "notes";
  /** Currently selected annotation ID (null if none) */
  selectedAnnotationId: string | null;
  /** Multiple selected annotation IDs */
  selectedAnnotationIds: Set<string>;
  /** Annotation ID being hovered (null if none) */
  hoveredAnnotationId: string | null;
}

/**
 * Annotations slice: manages all annotations across documents
 */
export interface AnnotationsSlice {
  /** All annotations, keyed by annotation ID */
  annotations: Map<string, Annotation>;
  /** Index: docId -> annotation IDs for that document */
  byDocument: Map<DocId, Set<string>>;
  /**
   * Index: page -> annotation IDs on that page (for PDF)
   * key: `${docId}:${page}`
   */
  byPage: Map<string, Set<string>>;
}

/**
 * Notes slice: manages markdown notes
 */
export interface NotesSlice {
  /** All notes, keyed by NoteId */
  notes: Map<NoteId, Note>;
  /** Index: docId -> note IDs that reference that document */
  byDocument: Map<DocId, Set<NoteId>>;
  /** Index: tag -> note IDs with that tag */
  byTag: Map<string, Set<NoteId>>;
}

/**
 * Job status for batch operations
 */
export type JobStatus = "pending" | "running" | "completed" | "failed";

/**
 * Job result for a single file in a batch operation
 */
export interface JobFileResult {
  /** Input file path or ID */
  input: string;
  /** Output file path (if successful) */
  output?: string;
  /** Error message (if failed) */
  error?: string;
  /** Status of this file */
  status: JobStatus;
}

/**
 * Batch job definition
 */
export interface Job {
  /** Unique job ID */
  id: string;
  /** Job type (organize, convert, compress, etc.) */
  type: string;
  /** Overall job status */
  status: JobStatus;
  /** ISO 8601 creation timestamp */
  createdAt: string;
  /** ISO 8601 completion timestamp (if done) */
  completedAt?: string;
  /** Progress: 0-100 */
  progress: number;
  /** Per-file results */
  results: JobFileResult[];
  /** Job-level error message (if failed) */
  error?: string;
}

/**
 * Jobs slice: manages batch operations
 */
export interface JobsSlice {
  /** All jobs, keyed by job ID */
  jobs: Map<string, Job>;
  /** Active job IDs (pending or running) */
  activeJobIds: Set<string>;
}

/**
 * Complete application state (union of all slices)
 */
export interface AppState {
  library: LibrarySlice;
  viewer: ViewerSlice;
  annotations: AnnotationsSlice;
  notes: NotesSlice;
  jobs: JobsSlice;
}

/**
 * Zustand store that holds the application state
 */
export type AppStore = StoreApi<AppState>;

/**
 * Creates initial empty state
 */
export function createInitialState(): AppState {
  return {
    library: { documents: new Map() },
    viewer: {
      currentDocId: null,
      currentPage: 0,
      zoom: 1.0,
      rotation: 0,
      sidebarOpen: true,
      sidebarPanel: "annotations",
      selectedAnnotationId: null,
      selectedAnnotationIds: new Set(),
      hoveredAnnotationId: null,
    },
    annotations: { annotations: new Map(), byDocument: new Map(), byPage: new Map() },
    notes: { notes: new Map(), byDocument: new Map(), byTag: new Map() },
    jobs: { jobs: new Map(), activeJobIds: new Set() },
  };
}

export function createAppStore(initialState: AppState = createInitialState()): AppStore {
  return createStore<AppState>(() => initialState);
}

/**
 * Serializable state (for persistence)
 *
 * Converts Maps and Sets to plain objects/arrays
 */
export interface SerializableState {
  library: { documents: Array<[DocId, Document]> };
  viewer: Omit<ViewerSlice, "selectedAnnotationIds"> & { selectedAnnotationIds: string[] };
  annotations: {
    annotations: Array<[string, Annotation]>;
    byDocument: Array<[DocId, string[]]>;
    byPage: Array<[string, string[]]>;
  };
  notes: { notes: Array<[NoteId, Note]>; byDocument: Array<[DocId, NoteId[]]>; byTag: Array<[string, NoteId[]]> };
  jobs: { jobs: Array<[string, Job]>; activeJobIds: string[] };
}

/**
 * Converts AppState to SerializableState
 */
export function serializeState(state: AppState): SerializableState {
  return {
    library: { documents: Array.from(state.library.documents.entries()) },
    viewer: { ...state.viewer, selectedAnnotationIds: Array.from(state.viewer.selectedAnnotationIds) },
    annotations: {
      annotations: Array.from(state.annotations.annotations.entries()),
      byDocument: Array.from(state.annotations.byDocument.entries()).map(([docId, ids]) =>
        [docId, Array.from(ids)] as [DocId, string[]]
      ),
      byPage: Array.from(state.annotations.byPage.entries()).map(([key, ids]) =>
        [key, Array.from(ids)] as [string, string[]]
      ),
    },
    notes: {
      notes: Array.from(state.notes.notes.entries()),
      byDocument: Array.from(state.notes.byDocument.entries()).map(([docId, ids]) =>
        [docId, Array.from(ids)] as [DocId, NoteId[]]
      ),
      byTag: Array.from(state.notes.byTag.entries()).map(([tag, ids]) => [tag, Array.from(ids)] as [string, NoteId[]]),
    },
    jobs: { jobs: Array.from(state.jobs.jobs.entries()), activeJobIds: Array.from(state.jobs.activeJobIds) },
  };
}

/**
 * Converts SerializableState back to AppState
 */
export function deserializeState(serialized: SerializableState): AppState {
  return {
    library: { documents: new Map(serialized.library.documents) },
    viewer: { ...serialized.viewer, selectedAnnotationIds: new Set(serialized.viewer.selectedAnnotationIds) },
    annotations: {
      annotations: new Map(serialized.annotations.annotations),
      byDocument: new Map(
        serialized.annotations.byDocument.map(([docId, ids]) => [docId, new Set(ids)] as [DocId, Set<string>]),
      ),
      byPage: new Map(serialized.annotations.byPage.map(([key, ids]) => [key, new Set(ids)] as [string, Set<string>])),
    },
    notes: {
      notes: new Map(serialized.notes.notes),
      byDocument: new Map(
        serialized.notes.byDocument.map(([docId, ids]) => [docId, new Set(ids)] as [DocId, Set<NoteId>]),
      ),
      byTag: new Map(serialized.notes.byTag.map(([tag, ids]) => [tag, new Set(ids)] as [string, Set<NoteId>])),
    },
    jobs: { jobs: new Map(serialized.jobs.jobs), activeJobIds: new Set(serialized.jobs.activeJobIds) },
  };
}

/**
 * Serializes a zustand store by reading its current snapshot.
 */
export function serializeStore(store: AppStore): SerializableState {
  return serializeState(store.getState());
}

/**
 * Hydrates a new zustand store from serialized state.
 */
export function createStoreFromSerialized(serialized: SerializableState): AppStore {
  return createAppStore(deserializeState(serialized));
}
