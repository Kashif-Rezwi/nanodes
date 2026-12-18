import type { Artwork } from "../playground";
import { usesRaster, type EditorState } from "./types";

export const codeFormats = [
  { value: "javascript", label: "JavaScript" },
  { value: "react", label: "React" },
  { value: "astro", label: "Astro" },
  { value: "vue", label: "Vue" },
  { value: "svelte", label: "Svelte" },
] as const;

type CodeFormat = typeof codeFormats[number]["value"];

function literal(value: unknown) {
  return JSON.stringify(value, null, 2).replaceAll("<", "\\u003c");
}

const prepare = `  // Keep intentional blank text lines and gaps. Trim only outer SVG padding.
  const { columns, rows } = settings;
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
  });`;

function mountDesignSource(prepared: boolean) {
  const input = prepared ? "frames" : "scenes";
  return `function mountDesign(host, settings, ${input}) {
  const { variant, duration, interval, transition, branding, autoplay, loop, advanceOnClick } = settings;
${prepared ? "" : prepare + "\n"}
  const display = mountDisplay(host, frames, {
    variant, duration, interval, transition, branding, autoplay, loop, advanceOnClick
  });
  const root = host.querySelector(".nanodes-display");
  root.style.setProperty("--nanodes-font-size", settings.glyphSize + "px");
  root.style.setProperty("--nanodes-glow-radius", settings.glowRadius + "px");
  root.style.setProperty("--nanodes-font-mono", "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace");
  root.style.background = "#161b23";
  root.style.colorScheme = "dark";
  if (variant === "text") {
    const glyph = root.querySelector(".nanodes-glyph");
    glyph.style.display = "grid";
    glyph.style.placeItems = "center";
  }
  return () => display.destroy();
}`;
}

export function embedCode({ drafts, settings }: EditorState, art: readonly Artwork[], format: CodeFormat = "javascript") {
  const prepared = drafts.some(usesRaster);
  const input = prepared ? "frames" : "scenes";
  const content = prepared ? art.map(({ frame }, index) => ({ ...frame, color: drafts[index].color })) :
    drafts.map(({ color, nodes, nodeGap }, index) => ({
      label: art[index].frame.label,
      color,
      gap: nodeGap,
      nodes: nodes.map(node => node.type === "svg"
        ? { type: node.type, path: node.path, scale: node.scale }
        : { type: node.type, text: node.text, align: node.align, wrap: node.wrap,
            letterSpacing: node.letterSpacing ?? 1, lineGap: node.lineGap ?? 1, unsupported: "error" }),
    }));
  const imports = `// Install a Nanodes build with the loop option.
import { ${prepared ? "" : "prepareFrames, "}mountDisplay } from "nanodes";
import "nanodes/styles.css";`;
  const mount = mountDesignSource(prepared);
  const data = `const settings = ${literal(settings)};\nconst ${input} = ${literal(content)};`;
  const script = `${imports}\n\n${data}\n\n${mount}`;

  switch (format) {
    case "react": return `"use client";

import { useEffect, useRef } from "react";
${script}

export default function NanodesDesign() {
  const host = useRef(null);
  useEffect(() => mountDesign(host.current, settings, ${input}), []);
  return <div ref={host} />;
}`;
    case "astro": {
      // Each element owns a different input contract. Separate names also let both designs share a page.
      const tag = prepared ? "nanodes-raster-design" : "nanodes-scene-design";
      return `---
${data}
// Keep glyph rows intact when serializing through an HTML attribute.
const design = JSON.stringify({ settings, ${input} }).replace(/[^\\x20-\\x7e]/g,
  char => "\\\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"));
---

<${tag} data-design={design} style="display: block" />

<script>
${imports}

${mount}

if (!customElements.get("${tag}")) {
  customElements.define("${tag}", class extends HTMLElement {
    cleanup;

    connectedCallback() {
      if (this.cleanup || !this.dataset.design) return;
      const { settings, ${input} } = JSON.parse(this.dataset.design);
      this.cleanup = mountDesign(this, settings, ${input});
    }

    disconnectedCallback() {
      this.cleanup?.();
      this.cleanup = undefined;
    }
  });
}
</script>`;
    }
    case "vue": return `<script setup>
import { ref, onMounted, onUnmounted } from "vue";
${script}

const host = ref(null);
let cleanup;
onMounted(() => { cleanup = mountDesign(host.value, settings, ${input}); });
onUnmounted(() => cleanup?.());
</script>

<template><div ref="host" /></template>`;
    case "svelte": return `<script>
import { onMount } from "svelte";
${script}

let host;
onMount(() => mountDesign(host, settings, ${input}));
</script>

<div bind:this={host}></div>`;
    case "javascript": return `// HTML: <div id="nanodes"></div>
// Run this module after the host exists, with a bundler that imports CSS.
${script}

// Call destroy() when removing the display.
export const destroy = mountDesign(document.getElementById("nanodes"), settings, ${input});`;
  }
}
