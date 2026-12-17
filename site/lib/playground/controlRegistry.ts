import { changeMode, frameModes, playgroundShapes } from "../playground";
import {
  defaults, usesRaster, type ControlOption, type EditorState, type FrameDraft, type Settings,
  type SliderRange, type SvgNode, type TextNode, type UpdateStrategy,
} from "./types";

export type Section = "frame" | "animation" | "appearance";
export interface Binding<T> {
  read: (state: EditorState, frame?: FrameDraft) => T;
  write: (state: EditorState, frame: FrameDraft | undefined, value: T) => EditorState;
}
interface Descriptor {
  id: string;
  label: string;
  hint?: string;
  section: Section;
  tier: "core" | "advanced";
  visibleWhen?: (state: EditorState, frame?: FrameDraft) => boolean;
  updateStrategy: UpdateStrategy;
}
export type Control = Descriptor & (
  | ({ controlType: "segmented" | "select"; options: readonly ControlOption[] } & Binding<string>)
  | ({ controlType: "slider" } & SliderRange & Binding<number>)
  | ({ controlType: "text"; multiline?: boolean } & Binding<string>)
  | ({ controlType: "color" | "path" } & Binding<string>)
  | ({ controlType: "toggle" } & Binding<boolean>)
);

function setting<K extends keyof Settings>(key: K): Binding<Settings[K]> {
  return {
    read: state => state.settings[key],
    write: (state, _, value) => ({ ...state, settings: { ...state.settings, [key]: value } }),
  };
}
function perFrame<T>(read: (frame: FrameDraft) => T, update: (frame: FrameDraft, value: T) => FrameDraft, fallback: T): Binding<T> {
  return {
    read: (_, frame) => frame ? read(frame) : fallback,
    write: (state, frame, value) => !frame ? state : {
      ...state, drafts: state.drafts.map(item => item === frame ? update(item, value) : item),
    },
  };
}
function textSetting<K extends keyof TextNode>(key: K, fallback: NonNullable<TextNode[K]>): Binding<NonNullable<TextNode[K]>> {
  return perFrame(frame => frame.nodes.find(node => node.type === "text")?.[key] ?? fallback,
    (frame, value) => {
      const first = frame.nodes.find(node => node.type === "text");
      return { ...frame, nodes: frame.nodes.map(node => node === first ? { ...node, [key]: value } : node) };
    }, fallback);
}
function imageSetting<K extends keyof SvgNode>(key: K, fallback: NonNullable<SvgNode[K]>): Binding<NonNullable<SvgNode[K]>> {
  return perFrame(frame => frame.nodes.find(node => node.type === "svg")?.[key] ?? fallback,
    (frame, value) => {
      const first = frame.nodes.find(node => node.type === "svg");
      return { ...frame, nodes: frame.nodes.map(node => node === first ? { ...node, [key]: value } : node) };
    }, fallback);
}
function choices<T extends string>(binding: Binding<T>, options: readonly { value: NoInfer<T>; label: string }[]) {
  return { options, read: binding.read, write(state: EditorState, frame: FrameDraft | undefined, value: string) {
    const match = options.find(option => option.value === value);
    return match ? binding.write(state, frame, match.value) : state;
  } };
}
const frameCore = { section: "frame", tier: "core", updateStrategy: "remount" } as const;
const frameAdvanced = { ...frameCore, tier: "advanced" } as const;
const animation = { section: "animation", tier: "core", updateStrategy: "controller" } as const;
const appearance = { section: "appearance", tier: "core", updateStrategy: "cssVar" } as const;
const hasText = (_: EditorState, frame?: FrameDraft) => !!frame?.nodes.some(node => node.type === "text");
const hasImage = (_: EditorState, frame?: FrameDraft) => !usesRaster(frame) && !!frame?.nodes.some(node => node.type === "svg");
const selectedImage = (frame: FrameDraft) => frame.nodes.find(node => node.type === "svg");
const preset = perFrame(frame => selectedImage(frame)?.preset ?? "custom", (frame, value) => {
  const first = selectedImage(frame);
  const shape = playgroundShapes.find(item => item.id === value);
  const previousShape = playgroundShapes.find(item => item.id === first?.preset);
  const defaultColor = (previousShape?.color ?? "#a9c8ff").toLowerCase();
  const preserveCustomColor = Boolean(first && frame.color.toLowerCase() !== defaultColor);
  return {
    ...frame,
    color: shape && !preserveCustomColor ? shape.color : frame.color,
    nodes: frame.nodes.map(node => node === first ? { ...node, preset: value, path: shape?.svg ?? node.path } : node),
  };
}, "custom");

export const controlRegistry: readonly Control[] = [
  { ...frameCore, id: "mode", label: "Mode", controlType: "segmented",
    ...choices(perFrame(frame => frame.mode, changeMode, "composed"), frameModes) },
  { ...frameCore, id: "image-source", label: "Image source", controlType: "segmented",
    visibleWhen: (_, frame) => frame?.mode === "svg",
    ...choices(perFrame(frame => frame.imageSource ?? "svg", (frame, imageSource) => ({ ...frame, imageSource }), "svg"),
      [{ value: "svg", label: "SVG" }, { value: "raster", label: "PNG or JPEG" }]) },
  { ...frameCore, id: "raster-tone", label: "Image tone", controlType: "segmented",
    visibleWhen: (_, frame) => usesRaster(frame),
    ...choices(perFrame(frame => frame.rasterTone ?? "dark", (frame, rasterTone) => ({ ...frame, rasterTone }), "dark"),
      [{ value: "dark", label: "Dark details" }, { value: "light", label: "Light details" }]) },
  { ...frameCore, id: "preset", label: "SVG preset", controlType: "select", visibleWhen: hasImage, ...preset,
    options: [...playgroundShapes.map(shape => ({ value: shape.id, label: shape.title })), { value: "custom", label: "Custom path" }] },
  { ...frameCore, id: "path", label: "SVG path", hint: "Filled path in a 24 × 24 view box.", controlType: "path",
    visibleWhen: (state, frame) => hasImage(state, frame) && preset.read(state, frame) === "custom", ...imageSetting("path", "") },
  { ...frameCore, id: "scale", label: "SVG scale", controlType: "slider", visibleWhen: hasImage,
    min: 0.5, max: 2, step: 0.1, defaultValue: 1, unit: "×", ...imageSetting("scale", 1) },
  { ...frameCore, id: "text", label: "Text", hint: "A–Z, 0–9, spaces, . - / and line breaks.", controlType: "text",
    visibleWhen: hasText, multiline: true, ...textSetting("text", "") },
  { ...frameCore, id: "align", label: "Text alignment", controlType: "segmented", visibleWhen: hasText,
    ...choices(textSetting("align", "center"), [{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }]) },
  { ...frameCore, id: "color", label: "Frame color", controlType: "color", updateStrategy: "cssVar",
    ...perFrame(frame => frame.color, (frame, color) => ({ ...frame, color }), "#a9c8ff") },
  { ...appearance, tier: "advanced", updateStrategy: "remount", id: "columns", label: "Grid width", controlType: "slider", min: 1, max: 512,
    sliderMin: 12, sliderMax: 120, step: 1, defaultValue: defaults.columns, unit: "cols", ...setting("columns") },
  { ...appearance, tier: "advanced", updateStrategy: "remount", id: "height", label: "Grid height", controlType: "segmented",
    options: [{ value: "auto", label: "Auto" }, { value: "fixed", label: "Fixed" }],
    read: state => state.settings.rows === "auto" ? "auto" : "fixed",
    write: (state, _, value) => ({ ...state, settings: { ...state.settings, rows: value === "auto" ? "auto" : defaults.rows } }) },
  { ...appearance, tier: "advanced", updateStrategy: "remount", id: "rows", label: "Fixed height", controlType: "slider", min: 1, max: 512,
    sliderMin: 6, sliderMax: 48, step: 1, defaultValue: defaults.rows, unit: "rows",
    visibleWhen: state => state.settings.rows !== "auto", read: state => Number(state.settings.rows), write: setting("rows").write },
  { ...animation, tier: "advanced", id: "autoplay", label: "Autoplay", hint: "Start playback when enabled or when loading a starter.",
    controlType: "toggle", ...setting("autoplay") },
  { ...appearance, tier: "advanced", id: "branding", label: "Branding badge", controlType: "toggle", updateStrategy: "remount", ...setting("branding") },
  { ...frameAdvanced, id: "letterSpacing", label: "Letter spacing", visibleWhen: hasText, controlType: "slider",
    min: 0, max: 512, sliderMin: 0, sliderMax: 8, step: 1, defaultValue: 1, unit: "cols", ...textSetting("letterSpacing", 1) },
  { ...frameAdvanced, id: "lineGap", label: "Line gap", visibleWhen: hasText, controlType: "slider",
    min: 0, max: 512, sliderMin: 0, sliderMax: 8, step: 1, defaultValue: 1, unit: "rows", ...textSetting("lineGap", 1) },
  { ...frameAdvanced, id: "nodeGap", label: "Node gap", visibleWhen: (_, frame) => (frame?.nodes.length ?? 0) > 1,
    controlType: "slider", min: 0, max: 512, sliderMin: 0, sliderMax: 12, step: 1, defaultValue: 2, unit: "rows",
    ...perFrame(frame => frame.nodeGap, (frame, nodeGap) => ({ ...frame, nodeGap }), 2) },
  { ...frameAdvanced, id: "wrap", label: "Wrap text", visibleWhen: hasText, controlType: "toggle", ...textSetting("wrap", true) },
  { ...frameAdvanced, id: "label", label: "Accessible label", hint: "Leave empty to use the frame description.", controlType: "text",
    ...perFrame(frame => frame.label, (frame, label) => ({ ...frame, label }), "") },
  { ...animation, id: "transition", label: "Transition", controlType: "select",
    ...choices(setting("transition"), [
      { value: "shimmer", label: "Shimmer" },
      { value: "scatter", label: "Seeded scatter" },
      { value: "dither", label: "Ordered dither" },
      { value: "cluster", label: "Clustered dissolve" },
      { value: "none", label: "None" },
    ]) },
  { ...animation, id: "duration", label: "Animation duration", controlType: "slider", updateStrategy: "remount",
    min: 0, max: 1200, step: 1, defaultValue: defaults.duration, unit: "ms", ...setting("duration") },
  { ...animation, id: "interval", label: "Frame interval", controlType: "slider",
    min: 500, max: 8000, step: 1, defaultValue: defaults.interval, unit: "ms", ...setting("interval") },
  { ...animation, id: "loop", label: "Loop", hint: "Repeat the sequence during playback.", controlType: "toggle", ...setting("loop") },
  { ...animation, id: "advanceOnClick", label: "Click glyph to advance", controlType: "toggle", ...setting("advanceOnClick") },
  { ...appearance, id: "variant", label: "Display style", controlType: "segmented", updateStrategy: "remount",
    ...choices(setting("variant"), [{ value: "image", label: "Image" }, { value: "text", label: "Text" }]) },
  { ...appearance, id: "glyphSize", label: "Glyph size", controlType: "slider",
    min: 6, max: 32, step: 1, defaultValue: defaults.glyphSize, unit: "px", ...setting("glyphSize") },
  { ...appearance, id: "glowRadius", label: "Glow radius", controlType: "slider",
    min: 0, max: 32, step: 1, defaultValue: defaults.glowRadius, unit: "px", ...setting("glowRadius") },
];
