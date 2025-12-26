import type { Annotation, DocId, Note, NoteId } from "marginalia-core";
import { createNote, isAreaNoteAnnotation, isHighlightAnnotation } from "marginalia-core";
import { useCallback, useMemo, useState } from "react";
import { useAppStore, useAppStoreActions } from "../../hooks/store";
import { NoteEditor } from "./NoteEditor";

type NotePanelProps = {
  docId: DocId;
  annotations: Annotation[];
  onClose?: () => void;
  onNavigateToAnnotation?: (annotationId: string) => void;
};

export function NotePanel({ docId, annotations, onClose, onNavigateToAnnotation }: NotePanelProps) {
  const notes = useAppStore((state) => state.notes.notes);
  const selectedAnnotationId = useAppStore((state) => state.viewer.selectedAnnotationId);
  const { addNote, updateNote, deleteNote } = useAppStoreActions();
  const [pinnedNoteId, setPinnedNoteId] = useState<NoteId | null>(null);

  const docNotes = useMemo(() => {
    const notesByAnchor = Array.from(notes.values()).filter((note) =>
      note.frontmatter.anchors.some((anchor) => anchor.docId === docId)
    );

    const notesByAnnotation = annotations.filter((ann) => "noteId" in ann && ann.noteId).map((ann) =>
      notes.get((ann as Extract<Annotation, { noteId?: string }>).noteId!)
    ).filter((n): n is Note => !!n);

    const combined = new Map<string, Note>();
    notesByAnchor.forEach((n) => combined.set(n.frontmatter.id, n));
    notesByAnnotation.forEach((n) => combined.set(n.frontmatter.id, n));

    return Array.from(combined.values()).toSorted((a, b) =>
      new Date(b.frontmatter.updated_at).getTime() - new Date(a.frontmatter.updated_at).getTime()
    );
  }, [notes, docId, annotations]);

  const annotationsWithNotes = useMemo(() => {
    return annotations.filter((ann) => {
      if (isHighlightAnnotation(ann)) {
        return !!ann.noteId;
      }
      if (isAreaNoteAnnotation(ann)) {
        return true;
      }
      return false;
    });
  }, [annotations]);

  const autoNoteId = useMemo<NoteId | null>(() => {
    if (!selectedAnnotationId) return null;

    const ann = annotations.find((a) => a.id === selectedAnnotationId);
    if (!ann) return null;

    if (!("noteId" in ann)) return null;
    const noteId = (ann as Extract<Annotation, { noteId?: string }>).noteId;
    if (!noteId) return null;

    return notes.has(noteId) ? noteId : null;
  }, [selectedAnnotationId, annotations, notes]);

  const safePinnedNoteId = pinnedNoteId && notes.has(pinnedNoteId) ? pinnedNoteId : null;
  const activeNoteId = safePinnedNoteId ?? autoNoteId;
  const activeNote = activeNoteId ? notes.get(activeNoteId) : undefined;

  const handleCreateNote = useCallback((annotationId?: string) => {
    let annotation: Annotation | undefined;
    if (annotationId) {
      annotation = annotations.find((ann) => ann.id === annotationId);
    }

    const noteId = crypto.randomUUID();
    const newNote = createNote(noteId, {
      anchors: annotation
        ? [{
          docId,
          page: "page" in annotation ? annotation.page : undefined,
          rect: isAreaNoteAnnotation(annotation) ? annotation.rect : undefined,
        }]
        : [{ docId }],
    });

    addNote(newNote);
    setPinnedNoteId(noteId);
  }, [addNote, annotations, docId]);

  const handleSaveNote = useCallback((noteId: NoteId, updates: { title?: string; body: string }) => {
    const note = notes.get(noteId);
    if (!note) return;

    updateNote(noteId, { body: updates.body, frontmatter: { ...note.frontmatter, title: updates.title } });
  }, [notes, updateNote]);

  const handleDeleteNote = useCallback((noteId: NoteId) => {
    if (window.confirm("Are you sure you want to delete this note?")) {
      deleteNote(noteId);
      setPinnedNoteId((cur) => (cur === noteId ? null : cur));
    }
  }, [deleteNote]);

  if (activeNote) {
    return (
      <NoteEditor
        note={activeNote}
        onSave={(updates) => {
          handleSaveNote(activeNote.frontmatter.id, updates);
          setPinnedNoteId(null);
        }}
        onCancel={() => setPinnedNoteId(null)} />
    );
  }

  return (
    <div className="flex flex-col h-full bg-surface-1 border-r border-border" style={{ width: 320 }}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div>
          <h2 className="text-sm font-semibold text-text-1">Notes</h2>
          <p className="text-xs text-text-2">{docNotes.length} {docNotes.length === 1 ? "note" : "notes"}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleCreateNote()}
            className="flex items-center p-2 text-primary hover:bg-surface-2 rounded transition-colors"
            title="Create new note">
            <i className="i-bi-plus-lg w-4 h-4" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="flex items-center p-2 text-text-2 hover:text-text-1 hover:bg-surface-2 rounded transition-colors"
              title="Close panel">
              <i className="i-bi-x w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {docNotes.length === 0
          ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <i className="i-bi-file-text w-12 h-12 text-text-3 mb-3" />
              <p className="text-sm text-text-2 mb-1">No notes yet</p>
              <p className="text-xs text-text-3 mb-4">Create notes to capture your thoughts and insights</p>
              <button
                onClick={() => handleCreateNote()}
                className="px-4 py-2 text-sm font-medium bg-primary text-white rounded hover:bg-primary/90 transition-colors">
                Create Note
              </button>
            </div>
          )
          : (
            <div className="py-2">
              {docNotes.map((note) => (
                <NoteListItem
                  key={note.frontmatter.id}
                  note={note}
                  annotations={annotationsWithNotes}
                  onClick={() => setPinnedNoteId(note.frontmatter.id)}
                  onDelete={() => handleDeleteNote(note.frontmatter.id)}
                  onNavigateToAnnotation={onNavigateToAnnotation} />
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

type NoteListItemProps = {
  note: Note;
  annotations: Annotation[];
  onClick: () => void;
  onDelete: () => void;
  onNavigateToAnnotation?: (annotationId: string) => void;
};

function NoteListItem({ note, annotations, onClick, onDelete, onNavigateToAnnotation }: NoteListItemProps) {
  const linkedAnnotations = useMemo(() => {
    return annotations.filter((ann) => {
      if (isHighlightAnnotation(ann)) {
        return ann.noteId === note.frontmatter.id;
      }
      if (isAreaNoteAnnotation(ann)) {
        return ann.noteId === note.frontmatter.id;
      }
      return false;
    });
  }, [annotations, note.frontmatter.id]);

  const preview = useMemo(() => {
    const title = note.frontmatter.title;
    const body = note.body.slice(0, 150);
    return title || body || "Empty note";
  }, [note]);

  const lastUpdated = useMemo(() => {
    const date = new Date(note.frontmatter.updated_at);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  }, [note.frontmatter.updated_at]);

  return (
    <div className="px-2 mb-1">
      <div className="w-full px-3 py-2 rounded transition-colors hover:bg-surface-2 group">
        <div className="flex items-start gap-2">
          <button onClick={onClick} className="flex-1 min-w-0 text-left">
            <div className="flex items-start justify-between gap-2 mb-1">
              <p className="text-sm font-medium text-text-1 line-clamp-1">{note.frontmatter.title || "Untitled"}</p>
              <span className="text-xs text-text-3 shrink-0">{lastUpdated}</span>
            </div>

            <p className="text-xs text-text-2 line-clamp-2 mb-2">{preview}</p>

            {/* Linked annotations */}
            {linkedAnnotations.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                {linkedAnnotations.map((ann) => (
                  <button
                    key={ann.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigateToAnnotation?.(ann.id);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-surface-3 text-text-2 hover:text-text-1 hover:bg-primary/20 rounded transition-colors"
                    title="Navigate to annotation">
                    <i className={`${isHighlightAnnotation(ann) ? "i-bi-highlighter" : "i-bi-bounding-box"} w-3 h-3`} />
                    Page {("page" in ann ? ann.page : 0) + 1}
                  </button>
                ))}
              </div>
            )}

            {/* Tags */}
            {note.frontmatter.tags && note.frontmatter.tags.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap mt-2">
                {note.frontmatter.tags.map((tag) => (
                  <span key={tag} className="text-xs text-text-3 px-1.5 py-0.5 bg-surface-3 rounded">#{tag}</span>
                ))}
              </div>
            )}
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1 text-text-2 hover:text-danger hover:bg-surface-3 rounded transition-colors opacity-0 group-hover:opacity-100"
            title="Delete note">
            <i className="i-bi-trash w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
