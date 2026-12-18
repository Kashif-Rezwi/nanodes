# Nanodes framework integration

[Website](https://nanodes.vercel.app) · [Playground](https://nanodes.vercel.app/#playground) · [API](https://github.com/Kashif-Rezwi/nanodes#prepare-content)

Install `nanodes` and import `nanodes/styles.css` once in your app’s global CSS entry point. Nanodes owns the DOM it creates inside an empty host. Mount it after the host exists, and destroy it when the component is removed.

These examples render a single static frame and work with the published `0.1.3` package. To animate, prepare multiple frames and use `autoplay: true`, or call `play()` from a visible control. Remount to replace content or use the controller to change playback and transition mode.

The expanded playground on `develop` exports full designs as JavaScript, React, Astro, Vue or Svelte. Generated designs include current playback settings and require a build with the `loop` option. See [local package integration](https://github.com/Kashif-Rezwi/nanodes#local-package-integration) to try the development build.

## React / Next.js

Use a client component. The effect cleanup also supports React Strict Mode’s development mount/cleanup cycle. In Next.js, load the CSS from the app layout or global stylesheet.

```tsx
'use client';

import { useEffect, useRef } from 'react';
import { prepareFrames, mountDisplay } from 'nanodes';

export default function Glyph() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!host.current) return;
    const frames = prepareFrames([
      { label: 'Hello', nodes: [{ type: 'text', text: 'HELLO' }] },
    ]);
    const display = mountDisplay(host.current, frames, { autoplay: false });
    return () => display.destroy();
  }, []);

  return <div ref={host} />;
}
```

The effect runs on the client; importing Nanodes does not access browser globals. See React’s [effect lifecycle](https://react.dev/reference/react/useEffect).

## Vue

```vue
<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { prepareFrames, mountDisplay } from 'nanodes';

const host = ref(null);
let display;

onMounted(() => {
  const frames = prepareFrames([
    { label: 'Hello', nodes: [{ type: 'text', text: 'HELLO' }] },
  ]);
  display = mountDisplay(host.value, frames, { autoplay: false });
});
onUnmounted(() => display?.destroy());
</script>

<template><div ref="host" /></template>
```

Vue’s [mounted/unmounted hooks](https://vuejs.org/api/composition-api-lifecycle.html) keep the display’s lifetime aligned with its host.

## Svelte

```svelte
<script>
  import { onMount } from 'svelte';
  import { prepareFrames, mountDisplay } from 'nanodes';

  let host;
  onMount(() => {
    const frames = prepareFrames([
      { label: 'Hello', nodes: [{ type: 'text', text: 'HELLO' }] },
    ]);
    const display = mountDisplay(host, frames, { autoplay: false });
    return () => display.destroy();
  });
</script>

<div bind:this={host}></div>
```

Keep the `onMount` callback synchronous so Svelte uses its returned cleanup function. See the [lifecycle documentation](https://svelte.dev/docs/svelte/lifecycle-hooks).

## Astro

Use a processed client-side script for mounted displays. A custom element gives each instance its own controller and cleanup, including when the element is removed during client-side navigation.

```astro
<nanodes-glyph-example></nanodes-glyph-example>

<script>
  import { prepareFrames, mountDisplay, type DisplayController } from 'nanodes';
  import 'nanodes/styles.css';

  class GlyphExample extends HTMLElement {
    private display?: DisplayController;

    connectedCallback() {
      if (this.display) return;
      const frames = prepareFrames([
        { label: 'Hello', nodes: [{ type: 'text', text: 'HELLO' }] },
      ]);
      this.display = mountDisplay(this, frames, { autoplay: false });
    }

    disconnectedCallback() {
      this.display?.destroy();
      this.display = undefined;
    }
  }

  if (!customElements.get('nanodes-glyph-example')) {
    customElements.define('nanodes-glyph-example', GlyphExample);
  }
</script>

<style>
  nanodes-glyph-example { display: block; }
</style>
```

See [Astro's processed scripts](https://docs.astro.build/en/guides/client-side-scripts/).

### Static server-rendered text

If you only need static text, prepare the glyph rows on the server and provide the original text for assistive technology. No mounted controller or client script is necessary.

```astro
---
import { prepareTextFrame } from 'nanodes';
import 'nanodes/styles.css';

const text = 'HELLO';
const glyphs = prepareTextFrame(text, { columns: 19 });
---

<div class="nanodes-text">
  <span class="visually-hidden">{text}</span>
  <pre class="nanodes-text-art" aria-hidden="true" style="--nanodes-columns: 19; --nanodes-rows: 3">{glyphs}</pre>
</div>

<style>
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
```

## Browser requirements and scope

Mounting requires DOM, `matchMedia`, `requestAnimationFrame` and `CSS.supports`; SVG preparation also requires Canvas 2D and Path2D. IntersectionObserver is optional: document visibility and manual pause still work without it. CSS uses container sizing, `color-mix()` and filters. Rendering and fonts vary by browser. Respect reduced-motion preferences and provide a separate playback control for autoplaying content.

The recipes use the framework’s own lifecycle APIs and share the same Nanodes controller. The repository tests generation in Node and display behavior in Chromium, with a separate cross-browser playground suite. Verify your integration in the framework and browsers you support.
