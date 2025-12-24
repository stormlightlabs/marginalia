import { describe, expect, it } from "vitest";
import type { Document } from "../../src/domain";
import { createNote } from "../../src/markdown";
import type { AnyCommand } from "../../src/store/commands";
import { createTimestamp } from "../../src/store/commands";
import {
  canRedo,
  canUndo,
  clearHistory,
  createHistory,
  getCommandCount,
  getCurrentState,
  getRedoCount,
  getUndoCount,
  maybeCreateSnapshot,
  pushCommand,
  redo,
  undo,
  validateHistory,
} from "../../src/store/history";
import { createInitialState } from "../../src/store/state";

describe("history", () => {
  describe("createHistory", () => {
    it("should create empty history", () => {
      const history = createHistory();

      expect(history.commands).toEqual([]);
      expect(history.currentIndex).toBe(-1);
      expect(history.snapshots).toEqual([]);
      expect(canUndo(history)).toBe(false);
      expect(canRedo(history)).toBe(false);
    });

    it("should accept custom config", () => {
      const history = createHistory({ maxCommands: 100, snapshotInterval: 10 });

      expect(history.config.maxCommands).toBe(100);
      expect(history.config.snapshotInterval).toBe(10);
    });
  });

  describe("pushCommand", () => {
    it("should add command to history", () => {
      let history = createHistory();

      const command: AnyCommand = { type: "viewer/setPage", timestamp: createTimestamp(), page: 5 };

      history = pushCommand(history, command);

      expect(history.commands).toHaveLength(1);
      expect(history.commands[0]).toEqual(command);
      expect(history.currentIndex).toBe(0);
      expect(canUndo(history)).toBe(true);
      expect(canRedo(history)).toBe(false);
    });

    it("should truncate future commands after undo", () => {
      let history = createHistory();

      const cmd1: AnyCommand = { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 };
      const cmd2: AnyCommand = { type: "viewer/setPage", timestamp: createTimestamp(), page: 2 };
      const cmd3: AnyCommand = { type: "viewer/setPage", timestamp: createTimestamp(), page: 3 };

      history = pushCommand(history, cmd1);
      history = pushCommand(history, cmd2);
      history = pushCommand(history, cmd3);
      expect(history.commands).toHaveLength(3);

      history = undo(history);
      history = undo(history);
      expect(history.currentIndex).toBe(0);

      const cmd4: AnyCommand = { type: "viewer/setPage", timestamp: createTimestamp(), page: 4 };
      history = pushCommand(history, cmd4);

      expect(history.commands).toHaveLength(2);
      expect(history.commands[0]).toEqual(cmd1);
      expect(history.commands[1]).toEqual(cmd4);
      expect(history.currentIndex).toBe(1);
    });

    it("should limit history size", () => {
      let history = createHistory({ maxCommands: 3, snapshotInterval: 10 });

      for (let i = 0; i < 5; i++) {
        history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: i });
      }

      expect(history.commands).toHaveLength(3);
      expect(history.currentIndex).toBe(2);
    });
  });

  describe("undo and redo", () => {
    it("should move backward with undo", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 2 });

      expect(history.currentIndex).toBe(1);
      expect(canUndo(history)).toBe(true);

      history = undo(history);
      expect(history.currentIndex).toBe(0);
      expect(canUndo(history)).toBe(true);

      history = undo(history);
      expect(history.currentIndex).toBe(-1);
      expect(canUndo(history)).toBe(false);
    });

    it("should move forward with redo", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 2 });

      history = undo(history);
      expect(history.currentIndex).toBe(0);
      expect(canRedo(history)).toBe(true);

      history = redo(history);
      expect(history.currentIndex).toBe(1);
      expect(canRedo(history)).toBe(false);
    });

    it("should not undo past beginning", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });

      history = undo(history);
      history = undo(history);

      expect(history.currentIndex).toBe(-1);
    });

    it("should not redo past end", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });

      history = redo(history);

      expect(history.currentIndex).toBe(0);
    });
  });

  describe("getCurrentState - replay determinism", () => {
    it("should return initial state when currentIndex is -1", () => {
      const history = createHistory();
      const state = getCurrentState(history);

      expect(state).toEqual(createInitialState());
    });

    it("should replay commands to get current state", () => {
      let history = createHistory();

      const commands: AnyCommand[] = [{ type: "viewer/setPage", timestamp: createTimestamp(), page: 5 }, {
        type: "viewer/setZoom",
        timestamp: createTimestamp(),
        zoom: 1.5,
      }, { type: "viewer/setRotation", timestamp: createTimestamp(), rotation: 90 }];

      for (const cmd of commands) {
        history = pushCommand(history, cmd);
      }

      const state = getCurrentState(history);

      expect(state.viewer.currentPage).toBe(5);
      expect(state.viewer.zoom).toBe(1.5);
      expect(state.viewer.rotation).toBe(90);
    });

    it("should handle undo correctly", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 5 });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 10 });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 15 });

      let state = getCurrentState(history);
      expect(state.viewer.currentPage).toBe(15);

      history = undo(history);
      state = getCurrentState(history);
      expect(state.viewer.currentPage).toBe(10);

      history = undo(history);
      state = getCurrentState(history);
      expect(state.viewer.currentPage).toBe(5);

      history = undo(history);
      state = getCurrentState(history);
      expect(state.viewer.currentPage).toBe(0);
    });

    it("should be deterministic - same history produces same state", () => {
      let history1 = createHistory();
      let history2 = createHistory();

      const commands: AnyCommand[] = [{ type: "viewer/setPage", timestamp: "2025-01-01T00:00:00.000Z", page: 5 }, {
        type: "viewer/setZoom",
        timestamp: "2025-01-01T00:00:01.000Z",
        zoom: 1.5,
      }];

      for (const cmd of commands) {
        history1 = pushCommand(history1, cmd);
        history2 = pushCommand(history2, cmd);
      }

      const state1 = getCurrentState(history1);
      const state2 = getCurrentState(history2);

      expect(state1).toEqual(state2);
    });
  });

  describe("snapshots", () => {
    it("should create snapshots at intervals", () => {
      let history = createHistory({ maxCommands: 1000, snapshotInterval: 3 });
      let state = createInitialState();

      for (let i = 0; i < 10; i++) {
        const command: AnyCommand = { type: "viewer/setPage", timestamp: createTimestamp(), page: i };
        history = pushCommand(history, command);
        state = getCurrentState(history);
        history = maybeCreateSnapshot(history, state);
      }

      expect(history.snapshots.length).toBeGreaterThan(0);
      expect(history.snapshots.length).toBeLessThanOrEqual(4);
    });

    it("should use nearest snapshot for replay", () => {
      let history = createHistory({ maxCommands: 1000, snapshotInterval: 2 });

      for (let i = 0; i < 5; i++) {
        const command: AnyCommand = { type: "viewer/setPage", timestamp: createTimestamp(), page: i };
        history = pushCommand(history, command);
        const state = getCurrentState(history);
        history = maybeCreateSnapshot(history, state);
      }

      const finalState = getCurrentState(history);
      expect(finalState.viewer.currentPage).toBe(4);
    });

    it("should not create snapshot after undo", () => {
      let history = createHistory({ maxCommands: 1000, snapshotInterval: 2 });
      let state = createInitialState();

      for (let i = 0; i < 5; i++) {
        history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: i });
        state = getCurrentState(history);
        history = maybeCreateSnapshot(history, state);
      }

      const snapshotCountBefore = history.snapshots.length;

      history = undo(history);
      state = getCurrentState(history);
      history = maybeCreateSnapshot(history, state);

      expect(history.snapshots.length).toBe(snapshotCountBefore);
    });
  });

  describe("utility functions", () => {
    it("should get command count", () => {
      let history = createHistory();

      expect(getCommandCount(history)).toBe(0);

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 2 });

      expect(getCommandCount(history)).toBe(2);
    });

    it("should get undo/redo counts", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 2 });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 3 });

      expect(getUndoCount(history)).toBe(3);
      expect(getRedoCount(history)).toBe(0);

      history = undo(history);
      expect(getUndoCount(history)).toBe(2);
      expect(getRedoCount(history)).toBe(1);

      history = undo(history);
      expect(getUndoCount(history)).toBe(1);
      expect(getRedoCount(history)).toBe(2);
    });

    it("should clear history", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 2 });

      history = clearHistory(history);

      expect(getCommandCount(history)).toBe(0);
      expect(history.currentIndex).toBe(-1);
      expect(history.snapshots).toEqual([]);
    });
  });

  describe("validateHistory", () => {
    it("should validate correct history", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });

      const error = validateHistory(history);
      expect(error).toBeNull();
    });

    it("should detect invalid currentIndex", () => {
      const history = createHistory();
      history.currentIndex = 10;

      const error = validateHistory(history);
      expect(error).toContain("Invalid currentIndex");
    });

    it("should detect invalid snapshot indices", () => {
      let history = createHistory();

      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 1 });
      history.snapshots.push({ commandIndex: 10, state: createInitialState() });

      const error = validateHistory(history);
      expect(error).toContain("Invalid snapshot commandIndex");
    });
  });

  describe("complex scenarios", () => {
    it("should handle complex undo/redo with state changes", () => {
      let history = createHistory();

      const doc: Document = {
        id: "doc-1",
        kind: "pdf",
        source: { type: "url", url: "https://example.com/test.pdf" },
        metadata: { title: "Test", authors: [], lastOpenedAt: new Date().toISOString() },
      };

      history = pushCommand(history, { type: "library/addDocument", timestamp: createTimestamp(), document: doc });
      history = pushCommand(history, { type: "viewer/openDocument", timestamp: createTimestamp(), docId: "doc-1" });
      history = pushCommand(history, { type: "viewer/setPage", timestamp: createTimestamp(), page: 10 });

      let state = getCurrentState(history);
      expect(state.library.documents.has("doc-1")).toBe(true);
      expect(state.viewer.currentDocId).toBe("doc-1");
      expect(state.viewer.currentPage).toBe(10);

      history = undo(history);
      state = getCurrentState(history);
      expect(state.viewer.currentPage).toBe(0);

      history = undo(history);
      state = getCurrentState(history);
      expect(state.viewer.currentDocId).toBe(null);

      history = undo(history);
      state = getCurrentState(history);
      expect(state.library.documents.has("doc-1")).toBe(false);

      history = redo(history);
      history = redo(history);
      history = redo(history);
      state = getCurrentState(history);
      expect(state.library.documents.has("doc-1")).toBe(true);
      expect(state.viewer.currentDocId).toBe("doc-1");
      expect(state.viewer.currentPage).toBe(10);
    });

    it("should handle notes with complex indices", () => {
      let history = createHistory();
      const note = createNote("note-1", { tags: ["tag1", "tag2"], anchors: [{ docId: "doc-1", page: 5 }] });

      history = pushCommand(history, { type: "notes/addNote", timestamp: createTimestamp(), note });

      let state = getCurrentState(history);
      expect(state.notes.notes.has("note-1")).toBe(true);
      expect(state.notes.byDocument.get("doc-1")).toEqual(new Set(["note-1"]));
      expect(state.notes.byTag.get("tag1")).toEqual(new Set(["note-1"]));
      expect(state.notes.byTag.get("tag2")).toEqual(new Set(["note-1"]));

      history = undo(history);
      state = getCurrentState(history);
      expect(state.notes.notes.has("note-1")).toBe(false);
      expect(state.notes.byDocument.has("doc-1")).toBe(false);
      expect(state.notes.byTag.has("tag1")).toBe(false);

      history = redo(history);
      state = getCurrentState(history);
      expect(state.notes.notes.has("note-1")).toBe(true);
      expect(state.notes.byDocument.get("doc-1")).toEqual(new Set(["note-1"]));
      expect(state.notes.byTag.get("tag1")).toEqual(new Set(["note-1"]));
    });
  });
});
