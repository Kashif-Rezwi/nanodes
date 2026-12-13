import type { Artwork } from "../playground";
import type { EditorState } from "./types";

function literal(value: unknown) {
  return JSON.stringify(value, null, 2).replaceAll("<", "\\u003c");
}

export function embedCode({ drafts, settings }: EditorState, art: readonly Artwork[]) {
  const scenes = drafts.map(({ color, nodes, nodeGap }, index) => ({
    label: art[index].frame.label,
    color,
    gap: nodeGap,
    nodes: nodes.map(node => node.type === "svg"
      ? { type: node.type, path: node.path, scale: node.scale }
      : { type: node.type, text: node.text, align: node.align, wrap: node.wrap,
          letterSpacing: node.letterSpacing ?? 1, lineGap: node.lineGap ?? 1, unsupported: "error" }),
  }));
  const install = settings.transition === "shimmer" || settings.transition === "none"
    ? "npm install nanodes"
    : `Install a Nanodes build that supports transition: ${JSON.stringify(settings.transition)}.`;
  return `// ${install}
// HTML: <div id="nanodes"></div>
// Run in the browser after the host exists, with a bundler that imports CSS.
import { prepareFrames, mountDisplay } from "nanodes";
import "nanodes/styles.css";

const settings = ${literal(settings)};
const scenes = ${literal(scenes)};

// Keep intentional blank text lines and gaps. Trim only outer SVG padding.
const { columns, rows, variant, duration, transition, branding } = settings;
const layouts = scenes.map(({ gap, ...scene }) => {
  const [frame] = prepareFrames([scene], { columns, gap });
  const lines = frame.ascii.split("\\n");
  if (scene.nodes[0].type === "svg") {
    while (lines.length > 1 && !lines[0].trim()) lines.shift();
  }
  if (scene.nodes.at(-1).type === "svg") {
    while (lines.length > 1 && !lines.at(-1).trim()) lines.pop();
  }
  return { frame, lines };
});
const height = rows === "auto" ? Math.max(...layouts.map(item => item.lines.length)) : rows;
const blank = " ".repeat(columns);
const frames = layouts.map(({ frame, lines }) => {
  const pad = height - lines.length;
  if (pad < 0) throw new Error("Increase grid height");
  const ascii = (blank + "\\n").repeat(Math.floor(pad / 2))
    + lines.join("\\n") + ("\\n" + blank).repeat(Math.ceil(pad / 2));
  return { ...frame, ascii };
});

const host = document.getElementById("nanodes");
const display = mountDisplay(host, frames, {
  variant, duration, transition, branding, autoplay: false, advanceOnClick: false
});
const root = host.querySelector(".nanodes-display");
root.style.setProperty("--nanodes-font-size", settings.glyphSize + "px");
root.style.setProperty("--nanodes-glow-radius", settings.glowRadius + "px");
root.style.setProperty("--nanodes-font-mono", "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace");
root.style.background = "#161b23";
root.style.colorScheme = "dark";
const glyph = root.querySelector(".nanodes-glyph");
if (variant === "text") {
  glyph.style.display = "grid";
  glyph.style.placeItems = "center";
}
${framesPlayback(drafts.length)}
// Call destroy() when removing the component.
export function destroy() {
${drafts.length > 1 ? "  clearTimeout(timer);\n  listeners.abort();\n  observer?.disconnect();\n" : ""}  display.destroy();
}`;
}

// The package's built-in autoplay and click handlers always wrap.
function framesPlayback(count: number) {
  if (count === 1) return "";
  return `
// Own the clock and activation so Loop off stops on the final frame.
const listeners = new AbortController();
const options = { signal: listeners.signal };
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let visible = true;
let hovered = false;
let playing = settings.autoplay;
let index = 0;
let timer;
function atEnd() {
  return !settings.loop && index === frames.length - 1;
}
function sync() {
  clearTimeout(timer);
  if (listeners.signal.aborted) return;
  if (settings.advanceOnClick) {
    glyph.setAttribute("aria-label", frames[index].label + ". Next frame");
    glyph.setAttribute("aria-disabled", String(atEnd()));
  }
  if (playing && !atEnd() && !reduced.matches && visible && !document.hidden
      && !hovered && document.activeElement !== glyph) {
    timer = setTimeout(advance, settings.interval);
  }
}
function advance() {
  if (atEnd()) return;
  index = (index + 1) % frames.length;
  display.show(index);
  sync();
}
function activate() {
  playing = false;
  advance();
}
if (settings.advanceOnClick) {
  glyph.tabIndex = 0;
  glyph.setAttribute("role", "button");
  glyph.addEventListener("click", activate, options);
  let space = false;
  glyph.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.key === "Enter") activate();
    else space = true;
  }, options);
  glyph.addEventListener("keyup", event => {
    if (event.key === " " && space) {
      space = false;
      activate();
    }
  }, options);
  glyph.addEventListener("blur", () => { space = false; }, options);
  document.addEventListener("visibilitychange", () => { space = false; }, options);
}
glyph.addEventListener("pointerenter", event => {
  hovered = event.pointerType !== "touch";
  sync();
}, options);
glyph.addEventListener("pointerleave", () => {
  hovered = false;
  sync();
}, options);
glyph.addEventListener("focus", sync, options);
glyph.addEventListener("blur", sync, options);
document.addEventListener("visibilitychange", sync, options);
reduced.addEventListener("change", sync, options);
const observer = typeof IntersectionObserver === "undefined" ? null :
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
observer?.observe(host);
sync();
`;
}
