import { prepareFrames, type GlyphFrame, type Scene } from "nanodes";
import { shapes } from "./content";

export type FrameMode = "text" | "svg" | "composed";
export type StarterId = "text" | "image" | "composed";

const pipelineShapes = [
  {
    id: "code",
    title: "Code brackets",
    name: "CODE",
    color: "#a8c2ff",
    svg: "M6 6L1 12L6 18L8 16L4.7 12L8 8ZM18 6L16 8L19.3 12L16 16L18 18L23 12ZM13 4H16L11 20H8Z",
  },
  {
    id: "database",
    title: "Database",
    name: "DATA",
    color: "#c5baff",
    svg: "M2 4C2 0 22 0 22 4S2 8 2 4ZM2 8C6 11 18 11 22 8V11C22 15 2 15 2 11ZM2 15C6 18 18 18 22 15V18C22 22 2 22 2 18Z",
  },
  {
    id: "cloud",
    title: "Cloud",
    name: "CLOUD",
    color: "#aacfee",
    svg: "M6 20A5 5 0 0 1 5 10C6 3 16 2 18 10A5 5 0 1 1 18 20Z",
  },
] as const;

export const playgroundShapes = [...shapes, ...pipelineShapes] as const;

export interface FrameDraft {
  id: string;
  mode: FrameMode;
  shape: (typeof playgroundShapes)[number];
  text: string;
  caption: string;
}

export interface StarterExample {
  id: StarterId;
  typeLabel: string;
  title: string;
  frames: readonly FrameDraft[];
}

export function createFrame(id: string, mode: FrameMode): FrameDraft {
  return { id, mode, shape: shapes[0], text: "HELLO", caption: shapes[0].name };
}

export const defaultExample: StarterExample = {
  id: "composed",
  typeLabel: "Image + text",
  title: "Project switcher",
  frames: ["STUDIO", "ATLAS", "TOOLKIT"].map((caption, index) => {
    const shape = shapes[index];
    return { ...createFrame(`project-${shape.id}`, "composed"), shape, caption };
  }),
};

export const starterExamples: readonly StarterExample[] = [
  {
    id: "text",
    typeLabel: "Text",
    title: "Portfolio headline",
    frames: ["DESIGNER", "DEVELOPER", "MAKER"].map((text) => ({
      ...createFrame(`headline-${text.toLowerCase()}`, "text"),
      text,
    })),
  },
  {
    id: "image",
    typeLabel: "Image",
    title: "From code to cloud",
    frames: pipelineShapes.map((shape) => ({
      ...createFrame(`pipeline-${shape.id}`, "svg"),
      shape,
    })),
  },
  defaultExample,
];

export const characterHint = "A–Z, 0–9, spaces, . - /";

export function frameName(draft: FrameDraft): string {
  if (draft.mode === "svg") return draft.shape.title;
  if (draft.mode === "text") return draft.text.trim() || "Untitled text";
  return draft.caption.trim() || "Untitled caption";
}

export function draftError(draft: FrameDraft): string {
  if (draft.mode === "svg") return "";
  const text = draft.mode === "text" ? draft.text.trim() : draft.caption.trim();
  if (!text) return draft.mode === "text" ? "Enter text." : "Enter a caption.";
  return /^[a-z0-9 .\-/]+$/i.test(text) ? "" : "Remove unsupported characters.";
}

const columns = 52;
const rows = 20;
const blank = " ".repeat(columns);

function sceneFor({ mode, shape, text, caption }: FrameDraft): Scene {
  const nodes: Scene["nodes"][number][] = [];
  if (mode !== "text") nodes.push({ type: "svg", path: shape.svg });
  if (mode !== "svg") {
    nodes.push({
      type: "text",
      text: (mode === "text" ? text : caption).trim(),
      align: "center",
      wrap: true,
      unsupported: "error",
    });
  }
  const label = mode === "text" ? text.trim() : shape.title;
  return {
    label: mode === "composed" ? `${label}: ${caption.trim()}` : label,
    color: mode === "text" ? "#a8c2ff" : shape.color,
    nodes,
  };
}

/** Prepare one frame independently and center its artwork in the shared preview grid. */
export function preparePlaygroundFrame(draft: FrameDraft): { frame: GlyphFrame } | { error: string } {
  const error = draftError(draft);
  if (error) return { error };

  const [frame] = prepareFrames([sceneFor(draft)], { columns });
  const lines = frame.ascii.split("\n");
  const first = lines.findIndex((line) => line.trim());
  const last = lines.findLastIndex((line) => line.trim());
  const artwork = first === -1 ? [] : lines.slice(first, last + 1);
  if (artwork.length > rows) {
    return { error: draft.mode === "composed" ? "Shorten the caption to fit." : "Shorten the text to fit." };
  }

  const empty = rows - artwork.length;
  const above = Math.floor(empty / 2);
  const ascii = [...Array<string>(above).fill(blank), ...artwork, ...Array<string>(empty - above).fill(blank)].join("\n");
  return { frame: { ...frame, ascii } };
}
