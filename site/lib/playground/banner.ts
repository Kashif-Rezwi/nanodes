import type { GlyphFrame } from "nanodes";
import { markPath } from "../content";
import type { Settings } from "./types";

function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  return ctx;
}

// Draw the settled target at the requested glyph size, independent of viewport and playback.
function renderBanner(frame: GlyphFrame, color: string, settings: Settings) {
  const { variant, glyphSize, glowRadius, branding } = settings;
  const rows = frame.ascii.split("\n");
  const canvas = document.createElement("canvas");
  const ctx = context(canvas);
  const font = `900 ${glyphSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.font = font;
  const gridWidth = ctx.measureText(rows[0]).width;
  const lineHeight = glyphSize * 1.05;
  const gridHeight = rows.length * lineHeight;
  const width = Math.max(720, gridWidth + 96);
  const height = Math.max(320, gridHeight + 96);
  const scale = Math.min(2, 2048 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const layer = document.createElement("canvas");
  layer.width = canvas.width;
  layer.height = canvas.height;
  const ink = context(layer);
  ink.scale(scale, scale);
  ink.font = font;
  ink.fillStyle = color;
  const block = ink.measureText("█");
  const baseline = (height - gridHeight + lineHeight + block.actualBoundingBoxAscent - block.actualBoundingBoxDescent) / 2;
  rows.forEach((row, i) => ink.fillText(row, (width - gridWidth) / 2, baseline + i * lineHeight));

  ctx.fillStyle = "#161b23";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (variant === "image") {
    const x = canvas.width / 2;
    const y = canvas.height / 2;
    const ambient = ctx.createRadialGradient(x, y, 0, x, y, 160 * scale);
    ambient.addColorStop(0, color + "22");
    ambient.addColorStop(0.5, color + "0c");
    ambient.addColorStop(1, color + "00");
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.save();
  ctx.shadowColor = variant === "image" ? color + "73" : "#6495ed52";
  ctx.shadowBlur = 2 * glowRadius * scale;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
  if (branding) {
    ctx.scale(scale, scale);
    ctx.translate(width - 48, height - 48);
    ctx.scale(0.5, 0.5);
    ctx.fillStyle = "#c5baff";
    ctx.fill(new Path2D(markPath));
  }
  return canvas;
}

export async function downloadBanner(frame: GlyphFrame, color: string, settings: Settings, filename: string) {
  const canvas = renderBanner(frame, color, settings);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG encoding failed");
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(anchor.href), 30_000);
}
