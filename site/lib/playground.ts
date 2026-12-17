import { prepareFrames, type GlyphFrame } from "nanodes";
import { shapes } from "./content";
import { usesRaster, type ContentNode, type Diagnostic, type FrameDraft, type FrameMode, type Settings, type StarterId } from "./playground/types";
import { sampleRaster } from "./playground/raster";

const pipelineShapes = [
  {
    id: "code",
    title: "Code brackets",
    name: "CODE",
    color: "#a9c8ff",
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

type Shape = (typeof playgroundShapes)[number];
export const frameModes: readonly { value: FrameMode; label: string }[] = [
  { value: "text", label: "Text" }, { value: "svg", label: "Image" }, { value: "composed", label: "Image + text" },
];

export function changeMode(frame: FrameDraft, mode: FrameMode): FrameDraft {
  const all = [...frame.nodes, ...frame.parked];
  const image = all.filter(node => node.type === "svg");
  const text = all.filter(node => node.type === "text" && node.role === (mode === "composed" ? "caption" : "body"));
  const nodes = mode === "svg" ? image : mode === "text" ? text : [...image, ...text];
  return { ...frame, mode, nodes, parked: all.filter(node => !nodes.includes(node)) };
}

export function createFrame(id: string, mode: FrameMode, preset?: Shape, words?: string): FrameDraft {
  const shape = preset ?? shapes[0];
  const nodes: ContentNode[] = [
    { id: id + "-svg", type: "svg", preset: shape.id, path: shape.svg, scale: 1 },
    { id: id + "-text", type: "text", role: "body", text: mode === "text" ? words ?? "HELLO" : "HELLO", align: "center", wrap: true },
    { id: id + "-caption", type: "text", role: "caption", text: mode === "composed" ? words ?? shape.name : shape.name, align: "center", wrap: true },
  ];
  return changeMode({ id, mode, nodes, parked: [], color: preset?.color ?? "#a9c8ff", label: "", nodeGap: 2 }, mode);
}

interface StarterExample {
  id: StarterId;
  typeLabel: string;
  title: string;
  frames: readonly FrameDraft[];
  rasterAsset?: string;
}

export const defaultExample: StarterExample = {
  id: "composed", typeLabel: "Image + text", title: "Project switcher",
  frames: ["STUDIO", "ATLAS", "TOOLKIT"].map((caption, index) =>
    createFrame("project-" + shapes[index].id, "composed", shapes[index], caption)),
};

export const starterExamples: readonly StarterExample[] = [
  { id: "text", typeLabel: "Text", title: "Portfolio headline",
    frames: ["DESIGNER", "DEVELOPER", "MAKER"].map(text => createFrame("headline-" + text.toLowerCase(), "text", shapes[0], text)) },
  { id: "image", typeLabel: "Image", title: "From code to cloud",
    frames: pipelineShapes.map(shape => createFrame("pipeline-" + shape.id, "svg", shape)) },
  defaultExample,
  { id: "saturn", typeLabel: "PNG", title: "README banner", rasterAsset: "/starters/saturn.png",
    frames: [{
      ...createFrame("saturn", "svg"),
      imageSource: "raster",
      label: "Saturn with rings and stars",
    }] },
];

export function frameName(frame: FrameDraft): string {
  const text = frame.nodes.find(node => node.type === "text");
  if (text) return text.text.trim().replace(/\s+/g, " ") || (text.role === "body" ? "Untitled text" : "Untitled caption");
  return imageName(frame);
}

function imageName(frame: FrameDraft) {
  if (usesRaster(frame)) return frame.label.trim() || "Raster image";
  const image = frame.nodes.find(node => node.type === "svg");
  return playgroundShapes.find(shape => shape.id === image?.preset)?.title ?? "Custom image";
}

interface PreparedArtwork {
  frame: GlyphFrame;
  lines: readonly string[];
}

type Prepared = PreparedArtwork | { error: Diagnostic };

function preparePlaygroundFrame(draft: FrameDraft, columns: number, rows: Settings["rows"]): Prepared {
  if (usesRaster(draft)) {
    if (!draft.raster) return { error: { field: "raster", message: "Choose a PNG or JPEG image." } };
    const lines = sampleRaster(draft.raster, columns, rows, draft.rasterTone === "light");
    if (!lines.some(line => line.trim())) {
      return { error: { field: "raster", message: "No visible glyphs. Try the other tone or a larger grid." } };
    }
    const frame = { ascii: lines.join("\n"), label: frameName(draft), color: draft.color };
    return { frame, lines };
  }
  const textNodes = draft.nodes.filter(node => node.type === "text");
  for (const node of textNodes) {
    if (!node.text.trim() && !draft.label.trim()) {
      return { error: { field: "text", message: node.role === "body" ? "Enter text or an accessible label." : "Enter a caption or an accessible label." } };
    }
    const invalidChars = Array.from(
      new Set(Array.from(node.text).filter(ch => !/[a-z0-9 .\-/\n\r]/i.test(ch))),
    );
    if (invalidChars.length) {
      const listed = invalidChars.slice(0, 5).map(ch => (ch.trim() ? ch : JSON.stringify(ch))).join(" ");
      const extra = invalidChars.length > 5 ? ` (+${invalidChars.length - 5} more)` : "";
      return {
        error: {
          field: "text",
          message: `Unsupported: ${listed}${extra}. Use A–Z, 0–9, spaces, . - / or line breaks.`,
        },
      };
    }
  }
  const name = frameName(draft);
  const label = draft.label.trim() || (draft.mode === "composed" ? imageName(draft) + ": " + name : name);
  try {
    const [frame] = prepareFrames([{ label, color: draft.color, nodes: draft.nodes.map(node =>
      node.type === "text" ? { ...node, unsupported: "error" } : node) }], { columns, gap: draft.nodeGap });
    const lines = frame.ascii.split("\n");
    // Remove only outer sampler padding. Intentional blank text lines and node gaps are content.
    let first = 0;
    let last = lines.length - 1;
    if (draft.nodes[0]?.type === "svg") {
      while (first < last && !lines[first].trim()) first++;
    }
    if (draft.nodes.at(-1)?.type === "svg") {
      while (first < last && !lines[last].trim()) last--;
    }
    return { frame, lines: lines.slice(first, last + 1) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Frame preparation failed.";
    return { error: { message, field: /svg|path/i.test(message) ? "path" : "text" } };
  }
}

function centerFrame({ frame, lines }: PreparedArtwork, blank: string, rows: number): GlyphFrame {
  const pad = rows - lines.length;
  const top = (blank + "\n").repeat(Math.floor(pad / 2));
  const bottom = ("\n" + blank).repeat(Math.ceil(pad / 2));
  return { ...frame, ascii: top + lines.join("\n") + bottom };
}

export interface Artwork { id: string; frame: GlyphFrame }

export interface PreviewCache {
  columns: number;
  rows: Settings["rows"];
  items: WeakMap<FrameDraft, Prepared>;
  rasterItems: WeakMap<FrameDraft, Prepared>;
  accepted: Map<string, PreparedArtwork>;
}

export function prepareSequence(drafts: readonly FrameDraft[], { columns, rows }: Pick<Settings, "columns" | "rows">, cache: PreviewCache) {
  if (cache.columns !== columns) cache.items = new WeakMap();
  if (cache.columns !== columns || cache.rows !== rows) cache.rasterItems = new WeakMap();
  cache.columns = columns;
  cache.rows = rows;
  const errors = new Map<string, Diagnostic>();
  const visible: { id: string; artwork: PreparedArtwork }[] = [];
  const nextAccepted = new Map<string, PreparedArtwork>();
  let height = rows === "auto" ? 1 : rows;
  for (const draft of drafts) {
    const items = usesRaster(draft) ? cache.rasterItems : cache.items;
    let prepared = items.get(draft);
    if (!prepared) {
      prepared = preparePlaygroundFrame(draft, columns, rows);
      items.set(draft, prepared);
    }
    let artwork: PreparedArtwork | undefined;
    if ("error" in prepared) {
      errors.set(draft.id, prepared.error);
    } else if (rows !== "auto" && prepared.lines.length > rows) {
      errors.set(draft.id, { message: `Frame needs ${prepared.lines.length} rows. Increase grid height or shorten the content.` });
    } else {
      artwork = prepared;
    }
    const accepted = artwork ?? cache.accepted.get(draft.id);
    if (accepted) {
      nextAccepted.set(draft.id, accepted);
      const { lines } = accepted;
      if (lines[0].length === columns && (rows === "auto" || lines.length <= rows)) {
        visible.push({ id: draft.id, artwork: accepted });
        height = Math.max(height, lines.length);
      }
    }
  }
  cache.accepted = nextAccepted;
  const blank = " ".repeat(columns);
  const art = visible.map(({ id, artwork }) => ({ id, frame: centerFrame(artwork, blank, height) }));
  return { errors, art };
}
