import type { EditorState, UpdateStrategy } from "./playground/types";

interface Entry { state: EditorState; strategy: UpdateStrategy }

interface EditorHistory {
  past: readonly Entry[];
  present: EditorState;
  future: readonly Entry[];
  // Only preparation / mount edits invalidate the display, including on undo and redo.
  mountRevision: number;
}

type EditorAction =
  | { type: "select"; id: string | null }
  | { type: "change"; value: EditorState; strategy: UpdateStrategy }
  | { type: "undo" | "redo" };

type HistoryShortcut = Pick<KeyboardEvent, "key" | "altKey" | "metaKey" | "ctrlKey" | "shiftKey">;

export function historyCommand(event: HistoryShortcut): "undo" | "redo" | undefined {
  if (event.altKey || !(event.metaKey || event.ctrlKey)) return;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (key === "y" && event.ctrlKey && !event.shiftKey) return "redo";
}

export function editorHistoryReducer(history: EditorHistory, action: EditorAction): EditorHistory {
  const { present, past, future, mountRevision } = history;
  if (action.type === "select") {
    return present.selectedId === action.id ? history : { ...history, present: { ...present, selectedId: action.id } };
  }
  if (action.type === "change") {
    if (present === action.value) return history;
    return {
      past: [...past, { state: present, strategy: action.strategy }], present: action.value, future: [],
      mountRevision: mountRevision + Number(action.strategy === "remount"),
    };
  }
  const undo = action.type === "undo";
  const entry = undo ? past.at(-1) : future[0];
  if (!entry) return history;
  const inverse = { state: present, strategy: entry.strategy };
  return {
    present: entry.state,
    past: undo ? past.slice(0, -1) : [...past, inverse],
    future: undo ? [inverse, ...future] : future.slice(1),
    mountRevision: mountRevision + Number(entry.strategy === "remount"),
  };
}
