import type { FrameDraft, StarterId } from "./playground";

export interface EditorState {
  drafts: readonly FrameDraft[];
  selectedId: string | null;
  activeId: StarterId;
}

export interface EditorHistory {
  past: readonly EditorState[];
  present: EditorState;
  future: readonly EditorState[];
}

type EditorAction =
  | { type: "select"; id: string | null }
  | { type: "change"; value: EditorState }
  | { type: "undo" | "redo" };

export function editorHistoryReducer(state: EditorHistory, action: EditorAction): EditorHistory {
  switch (action.type) {
    case "select":
      return { ...state, present: { ...state.present, selectedId: action.id } };
    case "change":
      return { past: [...state.past, state.present], present: action.value, future: [] };
    case "undo": {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      };
    }
    case "redo": {
      const next = state.future[0];
      if (!next) return state;
      return {
        past: [...state.past, state.present],
        present: next,
        future: state.future.slice(1),
      };
    }
  }
}
