import type { AnyCommand } from "./commands";
import { applyCommands } from "./commands";
import type { AppState } from "./state";
import { createInitialState } from "./state";

/**
 * History configuration
 */
export interface HistoryConfig {
  /** Maximum number of commands to keep in history */
  maxCommands: number;
  /** How often to create snapshots (every N commands) */
  snapshotInterval: number;
}

/**
 * Default history configuration
 */
export const DEFAULT_HISTORY_CONFIG: HistoryConfig = { maxCommands: 1000, snapshotInterval: 50 };

/**
 * State snapshot for efficient replay
 */
export interface Snapshot {
  /** Index in command history where this snapshot was taken */
  commandIndex: number;
  /** State at that point */
  state: AppState;
}

/**
 * History state
 */
export interface History {
  /** All commands in chronological order */
  commands: AnyCommand[];
  /** Current position in command history (commands[0..currentIndex] have been applied) */
  currentIndex: number;
  /** Periodic snapshots for efficient replay */
  snapshots: Snapshot[];
  /** Configuration */
  config: HistoryConfig;
}

/**
 * Creates a new empty history
 *
 * Note that -1 means no commands applied yet
 */
export function createHistory(config: HistoryConfig = DEFAULT_HISTORY_CONFIG): History {
  return { commands: [], currentIndex: -1, snapshots: [], config };
}

/**
 * Adds a command to history and returns updated history.
 * This truncates any future commands if we're in the middle of history.
 */
export function pushCommand(history: History, command: AnyCommand): History {
  const newCommands = history.commands.slice(0, history.currentIndex + 1);
  newCommands.push(command);

  const startIndex = Math.max(0, newCommands.length - history.config.maxCommands);
  const trimmedCommands = newCommands.slice(startIndex);

  const adjustedSnapshots = history.snapshots.map((snapshot) => ({
    ...snapshot,
    commandIndex: snapshot.commandIndex - startIndex,
  })).filter((snapshot) => snapshot.commandIndex >= 0);

  return {
    ...history,
    commands: trimmedCommands,
    currentIndex: trimmedCommands.length - 1,
    snapshots: adjustedSnapshots,
  };
}

/**
 * Moves backward in history (undo)
 */
export function undo(history: History): History {
  if (!canUndo(history)) {
    return history;
  }

  return { ...history, currentIndex: history.currentIndex - 1 };
}

/**
 * Moves forward in history (redo)
 */
export function redo(history: History): History {
  if (!canRedo(history)) {
    return history;
  }

  return { ...history, currentIndex: history.currentIndex + 1 };
}

/**
 * Checks if undo is possible
 */
export function canUndo(history: History): boolean {
  return history.currentIndex >= 0;
}

/**
 * Checks if redo is possible
 */
export function canRedo(history: History): boolean {
  return history.currentIndex < history.commands.length - 1;
}

/**
 * Gets the current state by replaying commands from the nearest snapshot
 */
export function getCurrentState(history: History, initialState: AppState = createInitialState()): AppState {
  if (history.currentIndex < 0) {
    return initialState;
  }

  let nearestSnapshot: Snapshot | null = null;
  for (const snapshot of history.snapshots) {
    if (snapshot.commandIndex <= history.currentIndex) {
      if (!nearestSnapshot || snapshot.commandIndex > nearestSnapshot.commandIndex) {
        nearestSnapshot = snapshot;
      }
    }
  }

  const startState = nearestSnapshot ? nearestSnapshot.state : initialState;
  const startIndex = nearestSnapshot ? nearestSnapshot.commandIndex + 1 : 0;

  const commandsToReplay = history.commands.slice(startIndex, history.currentIndex + 1);
  return applyCommands(startState, commandsToReplay);
}

/**
 * Creates a snapshot at the current position if needed
 */
export function maybeCreateSnapshot(history: History, currentState: AppState): History {
  if (history.currentIndex < history.commands.length - 1) {
    return history;
  }

  const commandsSinceLastSnapshot = history.snapshots.length > 0
    ? history.currentIndex - history.snapshots[history.snapshots.length - 1].commandIndex
    : history.currentIndex + 1;

  if (commandsSinceLastSnapshot < history.config.snapshotInterval) {
    return history;
  }

  const newSnapshot: Snapshot = { commandIndex: history.currentIndex, state: currentState };

  return { ...history, snapshots: [...history.snapshots, newSnapshot] };
}

/**
 * Clears all history
 */
export function clearHistory(history: History): History {
  return { ...history, commands: [], currentIndex: -1, snapshots: [] };
}

/**
 * Gets command count
 */
export function getCommandCount(history: History): number {
  return history.commands.length;
}

/**
 * Gets the number of commands that can be undone
 */
export function getUndoCount(history: History): number {
  return history.currentIndex + 1;
}

/**
 * Gets the number of commands that can be redone
 */
export function getRedoCount(history: History): number {
  return history.commands.length - history.currentIndex - 1;
}

/**
 * Serializable history (for persistence)
 */
export interface SerializableHistory {
  commands: AnyCommand[];
  currentIndex: number;
  snapshots: Array<{ commandIndex: number; state: any }>;
  config: HistoryConfig;
}

/**
 * Converts History to SerializableHistory
 *
 * Note: This doesn't serialize the state snapshots - caller should do that
 */
export function serializeHistory(history: History): SerializableHistory {
  return {
    commands: history.commands,
    currentIndex: history.currentIndex,
    snapshots: history.snapshots.map((snapshot) => ({ commandIndex: snapshot.commandIndex, state: snapshot.state })),
    config: history.config,
  };
}

/**
 * Converts SerializableHistory back to History
 *
 * Note: Caller should deserialize state snapshots first
 */
export function deserializeHistory(serialized: SerializableHistory): History {
  return {
    commands: serialized.commands,
    currentIndex: serialized.currentIndex,
    snapshots: serialized.snapshots.map((snapshot) => ({
      commandIndex: snapshot.commandIndex,
      state: snapshot.state as AppState,
    })),
    config: serialized.config,
  };
}

/**
 * Validates history invariants
 *
 * Returns error message if invalid, null if valid
 */
export function validateHistory(history: History): string | null {
  if (history.currentIndex < -1 || history.currentIndex >= history.commands.length) {
    return `Invalid currentIndex: ${history.currentIndex} (commands.length: ${history.commands.length})`;
  }

  for (const snapshot of history.snapshots) {
    if (snapshot.commandIndex < 0 || snapshot.commandIndex >= history.commands.length) {
      return `Invalid snapshot commandIndex: ${snapshot.commandIndex}`;
    }
  }

  for (let i = 1; i < history.snapshots.length; i++) {
    if (history.snapshots[i].commandIndex <= history.snapshots[i - 1].commandIndex) {
      return `Snapshots not in ascending order at index ${i}`;
    }
  }

  return null;
}
