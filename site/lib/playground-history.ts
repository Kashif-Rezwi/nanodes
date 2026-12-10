import type { EditorState, UpdateStrategy } from "./playground/types";

export const HISTORY_LIMIT = 100;
export const COALESCE_WINDOW_MS = 500;

interface Entry {
  state: EditorState;
  strategy: UpdateStrategy;
  coalesceKey?: string;
  timestamp?: number;
}

interface EditorHistory {
  past: readonly Entry[];
  present: EditorState;
  future: readonly Entry[];
  // Only preparation / mount edits invalidate the display, including on undo and redo.
  mountRevision: number;
}

type EditorAction =
  | { type: "select"; id: string | null }
  | { type: "change"; value: EditorState; strategy: UpdateStrategy; coalesceKey?: string; timestamp?: number }
  | { type: "undo" | "redo" };

type HistoryShortcut = Pick<KeyboardEvent, "key" | "altKey" | "metaKey" | "ctrlKey" | "shiftKey">;

export function historyCommand(event: HistoryShortcut): "undo" | "redo" | undefined {
  if (event.altKey || !(event.metaKey || event.ctrlKey)) return;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (key === "y" && event.ctrlKey && !event.shiftKey) return "redo";
}

function breakCoalesce(entries: readonly Entry[]): readonly Entry[] {
  const last = entries.at(-1);
  if (!last?.coalesceKey) return entries;
  return [...entries.slice(0, -1), { state: last.state, strategy: last.strategy }];
}

export function editorHistoryReducer(history: EditorHistory, action: EditorAction): EditorHistory {
  const { present, past, future, mountRevision } = history;
  if (action.type === "select") {
    return present.selectedId === action.id ? history : { ...history, present: { ...present, selectedId: action.id } };
  }
  if (action.type === "change") {
    if (present === action.value) return history;
    const previous = past.at(-1);
    const canCoalesce = Boolean(
      action.coalesceKey &&
      previous?.coalesceKey === action.coalesceKey &&
      action.timestamp !== undefined &&
      previous.timestamp !== undefined &&
      action.timestamp - previous.timestamp <= COALESCE_WINDOW_MS,
    );
    const nextPast: readonly Entry[] = canCoalesce && previous
      ? [
        ...past.slice(0, -1),
        {
          state: previous.state,
          strategy: previous.strategy === "remount" || action.strategy === "remount" ? "remount" : action.strategy,
          coalesceKey: action.coalesceKey,
          timestamp: action.timestamp,
        },
      ]
      : [
        ...past.slice(-(HISTORY_LIMIT - 1)),
        {
          state: present,
          strategy: action.strategy,
          coalesceKey: action.coalesceKey,
          timestamp: action.timestamp,
        },
      ];
    return {
      past: nextPast,
      present: action.value,
      future: [],
      mountRevision: mountRevision + Number(action.strategy === "remount"),
    };
  }
  const undo = action.type === "undo";
  const entry = undo ? past.at(-1) : future[0];
  if (!entry) return history;
  const inverse: Entry = { state: present, strategy: entry.strategy };
  return {
    present: entry.state,
    past: undo ? breakCoalesce(past.slice(0, -1)) : [...breakCoalesce(past), inverse],
    future: undo ? [inverse, ...future] : future.slice(1),
    mountRevision: mountRevision + Number(entry.strategy === "remount"),
  };
}
