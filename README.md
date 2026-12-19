# Nanodes

[![Nanodes. Small glyphs. Big personality. A lavender block-letter wordmark and a blue glyph spark.](docs/assets/readme-banner.png)](https://nanodes.vercel.app)

**Animated glyph text and SVG silhouettes for the web. Zero runtime dependencies.**

[Website](https://nanodes.vercel.app) · [Playground](https://nanodes.vercel.app/#playground) · [npm](https://www.npmjs.com/package/nanodes) · [Framework guide](docs/integrations.md)

Nanodes turns text and filled SVG paths into block-glyph artwork. Display a static wordmark, cycle through a portfolio's tech stack, or create a distinctive project banner. The original glyph treatment comes from [Kashif Rezwi's portfolio](https://kashif-rezwi.github.io/).

> **Release status:** The current npm release is `0.1.3`. This README also documents the upcoming changes on `develop`. The three cell dissolves, configurable looping, updated glyph interactions, and expanded playground require a compatible build. The quickstart and framework recipes work with `0.1.3`.

[Quickstart](#quickstart) · [Content API](#prepare-content) · [Playback](#display-and-playback) · [Styling](#styling-and-errors) · [Playground](#playground)

## Features

- Compose text and SVG silhouettes in a shared glyph grid.
- Display a single frame or animate a sequence with shimmer, cell dissolves or instant changes.
- Customize color, glow, sizing, alignment and spacing.
- Use keyboard advance, reduced-motion support and explicit lifecycle cleanup.
- Native ES modules, TypeScript declarations, separate CSS and server-friendly text preparation. No runtime or framework peer dependencies.

## Install

```sh
npm install nanodes
```

Use a modern browser and a bundler that resolves npm imports, or serve the compiled ESM and CSS yourself.

## Quickstart

Add a host and a playback control before your JavaScript runs:

```html
<div id="display"></div>
<button id="playback" type="button" aria-pressed="false">Play animation</button>
```

In your JavaScript entry point:

```js
import { prepareFrames, mountDisplay } from 'nanodes';
import 'nanodes/styles.css';

const frames = prepareFrames([
  { label: 'Hello', nodes: [{ type: 'text', text: 'HELLO' }] },
  { label: 'World', color: '#c5baff', nodes: [{ type: 'text', text: 'WORLD' }] },
], { columns: 24 });

const display = mountDisplay(document.querySelector('#display'), frames, {
  variant: 'text',
  autoplay: false,
  transition: 'shimmer',
});

const playback = document.querySelector('#playback');

function togglePlayback() {
  const playing = playback.getAttribute('aria-pressed') === 'true';
  if (playing) display.pause();
  else display.play();
  playback.setAttribute('aria-pressed', String(!playing));
}

playback.addEventListener('click', togglePlayback);

// On component removal:
// playback.removeEventListener('click', togglePlayback);
// display.destroy();
```

Click the glyph or use Enter or Space when it has focus to advance manually. The Play animation button controls automatic cycling. Keep the host empty before mounting and load the package stylesheet once.

## Prepare content

`prepareFrames(scenes, options?, document?)` returns an array of `{ ascii, label, color }` frames with one shared rectangular grid. A scene contains one or more ordered text or SVG nodes, a non-empty accessible label, and an optional CSS color (default `#a9c8ff`).

For example, stack a filled SVG silhouette above a caption:

```js
import { prepareFrames } from 'nanodes';

const frames = prepareFrames([
  {
    label: 'Spark — Create',
    color: '#a9c8ff',
    nodes: [
      { type: 'svg', path: 'M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z' },
      { type: 'text', text: 'CREATE' },
    ],
  },
], { columns: 38, align: 'center', gap: 2 });
```

Use these frames with `mountDisplay()` and its default `image` variant for the stacked presentation.

### Text nodes

Use `type: 'text'` and a `text` string. The block alphabet supports A–Z, 0–9, spaces, `.`, `-`, `/`, and line breaks. Lowercase is normalized to uppercase.

| Option | Default | Effect |
| --- | --- | --- |
| `align` | Grid alignment | `'left'`, `'center'`, or `'right'` |
| `letterSpacing` | `1` | Columns between glyphs |
| `lineGap` | `1` | Rows between lines |
| `wrap` | `false` | Wrap at glyph boundaries, including inside words |
| `unsupported` | `'blank'` | Replace unsupported characters with spaces, or use `'error'` |

### SVG nodes

Use `type: 'svg'`, filled path data in `path`, and optional positive `scale` (default `1`). The sampler expects a silhouette in a roughly 0–24 coordinate space and produces 12 glyph rows. Increasing the scale can crop the silhouette. Full SVG markup, strokes, transforms and image URLs require conversion to a filled path first.

### Grid options

| Option | Default | Effect |
| --- | --- | --- |
| `columns` | `38` | Width of the shared grid |
| `rows` | Tallest scene | Height of the shared grid |
| `gap` | `2` | Blank rows between nodes |
| `align` | `'left'` | Default text alignment |

Frames are padded at the bottom. Text or composed row overflow raises an error.

### Preparation helpers

- `prepareTextFrame(text, options?)` returns a glyph string with the original optical top row and a 76-column default. It accepts the text layout options plus `columns` and `rows`.
- `prepareImageFrames(items, document?)` accepts `{ name, svg, color, scaleModifier? }` items and returns the original 38 × 17 SVG-and-caption frames. The `svg` value is filled path data.

Importing Nanodes, `prepareTextFrame()` and text-only `prepareFrames()` work in Node.js and server rendering. SVG sampling requires browser Canvas 2D and Path2D. For static server-rendered markup, use the escaped glyph string in a `<pre aria-hidden="true" class="nanodes-text-art">` inside `.nanodes-text`, with a meaningful plain-text equivalent and the matching `--nanodes-columns` and `--nanodes-rows` values.

## Display and playback

`mountDisplay(host, frames, options?)` renders any non-empty sequence of `{ ascii, label, color }` frames with equal grid dimensions. Mount in the browser. The display snapshots its input and options. Call `destroy()` when removing the host, or remount to replace the frames or initial options.

### Display options

| Option | Default | Effect |
| --- | --- | --- |
| `variant` | `'image'` | Image presentation or compact `'text'` styling |
| `autoplay` | `true` | Start cycling when multiple frames exist |
| `loop`* | `true` | Repeat the sequence or stop at its final frame |
| `transition` | `'shimmer'` | Transition mode (see below) |
| `duration` | `320` | Transition duration in milliseconds (`0` for instant) |
| `interval` | `3400` | Time between automatic advances in milliseconds (minimum `1`) |
| `pauseOnHover` | `true` | Hold automatic cycling while the pointer is over the glyph |
| `pauseWhenOffscreen` | `true` | Suspend fully offscreen displays when IntersectionObserver is available |
| `advanceOnClick` | `true` | Enable click, tap and keyboard advance when multiple frames exist |
| `branding` | `true` | Show the Explore Nanodes link in the display corner |

Both `duration` and `interval` accept finite values up to 2,147,483,647 milliseconds.

\* The `loop` option is available on `develop`.

### Transitions

| Value | Effect |
| --- | --- |
| `'shimmer'` | Diagonal glyph shimmer |
| `'scatter'`* | Seeded cell-by-cell dissolve |
| `'dither'`* | Ordered 4 × 4 dissolve |
| `'cluster'`* | Dissolve in 3 × 2 cell groups |
| `'none'` | Immediate frame change |

\* The dissolve presets, with integrated glyph scramble, are available on `develop`. The published package supports `'shimmer'` and `'none'`.

### Display controller

| Method | Effect |
| --- | --- |
| `next()` | Advance to the next frame |
| `show(index)` | Select a frame by its zero-based index |
| `play()` | Enable automatic cycling |
| `pause()` | Stop automatic cycling |
| `setTransition(mode)` | Set the transition for subsequent advances. Choosing `'none'` settles an active transition immediately |
| `destroy()` | Remove owned DOM, timers, animation frames, observers and listeners. Safe to repeat |

### Interaction and accessibility

- The current development build preserves playback during glyph activation. Hover holds automatic advances, and leaving the glyph waits a fresh interval. The published `0.1.3` package also holds autoplay while the glyph is focused.
- Manual pause persists across selection, hover, visibility and motion changes. An active visible transition may finish.
- With `loop: false`, autoplay stops at the final frame and `next()` has no effect there. Use `show(index)` to select another frame, or call `play()` to restart from the first frame once playback holds clear.
- Hidden documents settle the selected frame and suspend work. Fully offscreen displays do the same when `pauseWhenOffscreen` is enabled and IntersectionObserver is available.
- Reduced motion settles transitions and suspends autoplay. Manual selection remains available. Give visitors a separate playback control when using autoplay alongside other page content.
- Supply meaningful frame labels. Animated character cells are hidden from assistive technology. Setting `advanceOnClick: false` removes glyph button semantics, and setting `branding: false` removes the Explore link and its tab stop.

## Styling and errors

Set CSS custom properties on your display host. For example:

```css
#display {
  --nanodes-font-size: 1rem;
  --nanodes-glow-radius: 6px;
}
```

| Property | Effect |
| --- | --- |
| `--nanodes-font-mono` | Glyph monospace font stack |
| `--nanodes-font-size` | Maximum glyph font size; scales to fit the host |
| `--nanodes-glow-radius` | Glyph glow radius |
| `--nanodes-color` | Mounted frame color, set by the display |
| `--nanodes-accent-text`, `--nanodes-accent` | Static text color and glow |
| `--nanodes-branding-hover` | Explore link hover background |
| `--nanodes-branding-inset` | Preferred distance of the Explore link from the display edges (default `26px`) |

The host supplies the layout and available width. The Explore badge follows the host's `color-scheme`. Customize `.nanodes-glyph:focus-visible` if needed, keeping a visible keyboard focus indicator. Font appearance can vary across platforms.

Grid dimensions accept integers from 1–512. Letter spacing, line gaps and node gaps accept 0–512. Empty text produces blank glyph rows. Invalid dimensions, options, selections, blank labels, oversized content, and invalid or empty sampled paths raise errors. CSS colors are validated on mount. Mounting requires DOM, `matchMedia`, `requestAnimationFrame` and `CSS.supports`. Transitions to or from custom frames containing UTF-16 surrogate code units (such as some emoji) settle immediately.

## Playground

The [online playground](https://nanodes.vercel.app/#playground) is a visual editor for creating glyph displays. The expanded editor on `develop` adds the following workflows:

- Choose a starter or build a sequence of 1–24 frames using text, SVG paths, or both. Adjust each frame’s color and content, then customize playback, appearance and the grid.
- In the Frame section, choose **Image** mode and select **PNG or JPEG** as the image source to convert a local image into glyphs. Image + text uses SVG paths. Use **Dark details** for dark subjects on light backgrounds or **Light details** for light subjects on dark backgrounds. Image sampling happens locally in the editor, which accepts files up to 10 MiB, 8,192 pixels per side and 16 megapixels.
- Use the portfolio tech-stack or single-image Saturn README banner examples as starting points. Open the example in the editor to customize it.
- Choose JavaScript, React, Astro, Vue or Svelte, then **Copy code** for the full validated design. Raster sequences include their prepared glyph rows and need no original image file in the consumer app.
- Use the download icon in the top-right corner of the preview to save the selected settled frame as a PNG. Add the exported image to a README with meaningful alt text.

Use the transport controls to select or play frames. Sequence settings update during playback. Editing a frame holds its selection until focus leaves the frame controls, then playback resumes once the design is valid if it was playing. Manual Pause persists across setting changes. **Alt + Left/Right Arrow** reorders a focused frame tab; **Ctrl/⌘ + Z** undoes changes and **Ctrl/⌘ + Shift + Z** redoes them (Ctrl + Y also works).

PNG and JPEG input is a website editor feature. The library accepts text, filled SVG paths and already prepared glyph frames. See [local package integration](#local-package-integration) for a compatible build of the development API.

## Framework integration

For React/Next.js, Astro, Vue and Svelte, see the [framework guide](docs/integrations.md). Mount after the empty host exists in the browser, and call `destroy()` during cleanup. Pure text preparation can run on the server.

## Local package integration

Build and pack a local library artifact to try this checkout in another project:

```sh
npm ci
npm pack
```

Install the generated tarball in the consumer project (replace the path with yours):

```sh
npm install /absolute/path/to/nanodes-0.1.3.tgz
```

The imports are still `nanodes` and `nanodes/styles.css`. The tarball contains compiled ESM, declarations, CSS and consumer documentation.

## Website development

The website and playground live in `site/`, an independent Next.js App Router app that consumes the compiled local library. Use Node.js 24 and follow the [development setup](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/development.md#setup).

The site is statically exported to `site/out/` and served by Vercel. See the [architecture guide](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/architecture.md#website) for website and distribution details.

## Verification and development

From the repository root, after setup:

```sh
npm run verify
```

CI uses the same command for generation and display tests, package inspection and the production website build. See the [development guide](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/development.md) for targeted checks and contribution workflow, [architecture](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/architecture.md) for implementation details, [roadmap](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/roadmap.md) for planned work, and [changelog](CHANGELOG.md) for release notes.

## License

[MIT](LICENSE). The library includes the portfolio-derived glyph alphabet and renderer. Portfolio technology-brand paths and website font files remain outside the npm package. Consumers supply and license their own SVG paths.
