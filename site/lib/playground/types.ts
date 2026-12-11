import type { DisplayOptions, SvgNode as NanodesSvg, TextNode as NanodesText } from "nanodes";

export type FrameMode = "text" | "svg" | "composed";
export type StarterId = "text" | "image" | "composed";
export type UpdateStrategy = "cssVar" | "controller" | "remount";
export type TextNode = NanodesText & { id: string; role: "body" | "caption" };
export type SvgNode = NanodesSvg & { id: string; preset: string };
export type ContentNode = TextNode | SvgNode;

export interface ControlOption { value: string; label: string }

export interface SliderRange {
  min: number;
  max: number;
  sliderMin?: number;
  sliderMax?: number;
  step: number;
  unit: string;
  defaultValue: number;
}

export interface FrameDraft {
  id: string;
  mode: FrameMode;
  nodes: readonly ContentNode[];
  // Retain alternate content when switching between the three simple modes.
  parked: readonly ContentNode[];
  color: string;
  label: string;
  nodeGap: number;
}

export interface Settings {
  transition: NonNullable<DisplayOptions["transition"]>;
  duration: number;
  interval: number;
  loop: boolean;
  autoplay: boolean;
  advanceOnClick: boolean;
  variant: NonNullable<DisplayOptions["variant"]>;
  glyphSize: number;
  glowRadius: number;
  columns: number;
  rows: number | "auto";
  branding: boolean;
}

export const MIN_FRAMES = 1;
export const MAX_FRAMES = 24;

export const defaults = {
  transition: "shimmer", duration: 320, interval: 3400, loop: false, autoplay: false, advanceOnClick: true,
  variant: "image", glyphSize: 18, glowRadius: 12, columns: 52, rows: 20, branding: true,
} satisfies Settings;

export interface EditorState {
  drafts: readonly FrameDraft[];
  selectedId: string | null;
  activeId: StarterId;
  settings: Settings;
}

export interface Diagnostic { message: string; field?: "path" | "text" }
