# Nanodes

[![Nanodes — Small glyphs. Big personality.](https://nanodes.vercel.app/opengraph-image)](https://nanodes.vercel.app)

**Animated glyph text and SVG silhouettes for the web. Zero runtime dependencies.**

[Website](https://nanodes.vercel.app) · [Playground](https://nanodes.vercel.app/#playground) · [npm](https://www.npmjs.com/package/nanodes)

Nanodes turns text and SVG paths into block-glyph displays with diagonal shimmer transitions. The visual treatment comes from [Kashif Rezwi's portfolio](https://kashif-rezwi.github.io/).

## Features

- Text and SVG nodes, individually or stacked in one frame.
- Multiline text, alignment, glyph spacing, and optional wrapping.
- Static display or automatic cycling, with shimmer or instant changes.
- Color, glow, keyboard advance, reduced-motion support, and explicit cleanup.
- Native ES modules, separate CSS, TypeScript declarations, and server-friendly text preparation.

Images are filled SVG **path silhouettes** in a roughly 0–24 coordinate space. Text uses the original uppercase block alphabet: A–Z, numbers, spaces, `.`, `-`, and `/`.

## Install

```sh
npm install nanodes
```

ES modules only; no runtime or framework peer dependencies. Use a bundler that resolves npm imports, or serve the compiled modules yourself. TypeScript declarations and CSS are included.

## Playground

Open the [playground](https://nanodes.vercel.app/#playground) and choose a starter sequence for text, preset SVG shapes, or a shape with a caption. Select a frame in the strip or use the arrows below the preview to edit it. Use **+** to add a frame and **×** to remove it. Each sequence holds 1–24 frames.

While a frame button has focus, use **Alt + Left Arrow** or **Alt + Right Arrow** to move it. Use **⌘/Ctrl + Z** inside the editor to undo and **⌘/Ctrl + Shift + Z** to redo. **Ctrl + Y** also redoes. History includes adding, removing and reordering frames, changing their content or settings, and loading a starter.

Use **Frame** to edit multiline text, a preset or custom SVG path, alignment, scale, and color. **Animation** controls timing and glyph activation. **Appearance** controls display style, glyph size, and glow. Open **Advanced** for grid dimensions, spacing, wrapping, the accessible label, autoplay, and branding. Enter a number in a slider’s readout for a precise value, or double-click to reset it.

The starter plays in a loop by default. Turn off **Loop** for a one-shot sequence or **Autoplay** to start playback manually. Hover over the glyph to hold playback. Click it or press Enter or Space to advance one frame. An active sequence resumes when the pointer leaves. With reduced motion, use Previous and Next to step through frames without animation.

Choose **JavaScript**, **React**, **Astro**, **Vue**, or **Svelte** under **Code format**, then use **Copy code** to export the entire sequence and its settings.

In **Frame → Image**, select **PNG or JPEG** to sample a local image into the glyph grid. Use **Dark details** for dark marks and **Light details** for light marks. The **README banner** starter shows a single Saturn image you can restyle and download with **Download frame as PNG**. For sequences containing raster images, **Copy code** includes the sampled glyph rows so the design runs independently of the source file.

## Prepare content

```js
import { prepareFrames, mountDisplay } from 'nanodes';
import 'nanodes/styles.css';

const frames = prepareFrames([
  {
    label: 'Hello from Nanodes',
    color: '#a9c8ff',
    nodes: [
      { type: 'svg', path: 'M2 2H22V22H2Z' },
      { type: 'text', text: 'HELLO\nNANODES', align: 'center' },
    ],
  },
], { columns: 38, gap: 2 });

const display = mountDisplay(document.querySelector('#display'), frames, {
  autoplay: false,
});
// Call display.destroy() when the host is removed.
```

Add `<div id="display"></div>` to the page before mounting. The host supplies layout and available width. Load `nanodes/styles.css` once in your app’s stylesheet entry point.

This mount shows the Nanodes mark in the bottom-right corner. Hover or focus the badge to expand it and reveal “Explore” with a new-tab arrow beside the mark. The link opens the Nanodes website in a new tab. To hide the badge for a display, pass `branding: false` when mounting:

```js
const display = mountDisplay(document.querySelector('#display'), frames, {
  autoplay: false,
  branding: false,
});
```

- A scene has a non-empty accessible `label`, optional `color` (default `#a9c8ff`), and one or more nodes.
- Text nodes contain `type: 'text'` and `text`. Options: `align` (`left`, `center`, `right`), `letterSpacing` (default 1 glyph column), `lineGap` (default 1 glyph row), `wrap` (default false), and `unsupported` (`blank` or `error`, default `blank`). Wrapping breaks at glyph boundaries, including inside words; it never clips part of a glyph.
- SVG nodes contain `type: 'svg'`, path data in `path`, and optional positive `scale` (default 1). Each occupies a 12-row raster; enlarging the scale can crop the silhouette within that raster. SVG documents, strokes, transforms, photographs, and image URLs are outside this sampler's scope.
- Composition options: `columns` (default 38), `rows` (default tallest scene), `gap` between nodes (default 2), and inherited text `align` (default left). Frames are padded at the bottom into a shared grid; text and composed row overflow fail instead of truncating the frame.

Two helpers preserve the original portfolio treatment:

- `prepareTextFrame(text, options?)` returns a glyph string with the original optical top row and 76-column default. It accepts text layout options plus `columns` and `rows`.
- `prepareImageFrames(items, document?)` accepts `{ name, svg, color, scaleModifier? }` items and returns the original 38 × 17 SVG/label frames using the shared composer. `svg` is path data, not markup.

Both `prepareTextFrame` and text-only `prepareFrames` work during SSR. SVG preparation requires a browser document (optional third argument to `prepareFrames`). Importing the modules requires no browser globals. For static markup, place escaped glyph output in a `<pre aria-hidden="true">` with a meaningful plain-text equivalent. Use the matching `.nanodes-text` / `.nanodes-text-art` CSS classes for the original text treatment.

## Framework integration

Mount into an empty host after it exists in the browser and call `destroy()` on component removal. React/Next.js, Vue, Svelte, and Astro lifecycle examples are in [the integration guide](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/integrations.md). Keep browser-only mounting and SVG sampling out of server-rendering code; pure text preparation supports SSR.

## Local package integration

To try changes from this checkout, build a local tarball:

```sh
npm ci
npm pack
```

`prepack` builds the library automatically. In another project, install the generated artifact:

```sh
npm install /absolute/path/to/nanodes-0.1.3.tgz
```

Import from `nanodes` and `nanodes/styles.css` as shown above. The tarball contains compiled ES modules, declarations, CSS, and package documentation. The portfolio is the first integration of the extracted text and SVG treatment.

## Display and playback

`mountDisplay(host, frames, options?)` accepts prepared `{ ascii, label, color }` frames sharing one rectangular grid. Mount after the browser element exists and call `destroy()` from your framework's cleanup hook. No framework wrapper or peer dependency is required.

Animated transitions treat each UTF-16 code unit as one cell. A change to or from a custom frame containing surrogate code units, such as an emoji outside the Basic Multilingual Plane, shows the target frame immediately.

Display options:

- `variant: 'image' | 'text'` — styling, default `image`.
- `branding: boolean` — default true for both variants. Set false to remove the badge and its tab stop without changing the display layout.
- `autoplay: boolean` — default true for multiple frames. When an autoplaying display sits alongside other content, give visitors a pause control using the display controller.
- `loop: boolean` — default true. Set false to complete playback at the final frame. `show()` can inspect any frame after completion. Calling `play()` from the final frame restarts at the first frame once playback holds clear.
- `transition` defaults to `'shimmer'` (diagonal shimmer). Use `'none'` for an instant change. The three cell dissolves are `'scatter'` (seeded scatter), `'dither'` (ordered 4 × 4 pattern), and `'cluster'` (3 × 2 tiles). The dissolve values require a build with the new presets. The published `0.1.3` package supports Shimmer and None.
- `duration` and `interval` — milliseconds, defaults 320 and 3400. Zero duration swaps glyphs immediately; the interval must be positive.
- `pauseOnHover` and `advanceOnClick` — default true. Disabling click advance also removes button semantics. Programmatic selection still works.
- `pauseWhenOffscreen` — default true. IntersectionObserver suspends fully offscreen displays; set false when the host manages visibility. Browsers without IntersectionObserver still honor document visibility and manual pause.

The controller provides `next()`, `show(index)`, `play()`, `pause()`, `setTransition(transition)`, and `destroy()`. Transition changes preserve selection and the playback deadline. Choosing an animated transition applies it on the next advance. Choosing `none` settles an active transition immediately. Frames and initial options are snapshotted on mount. Remount to replace content or other configuration.

Playback follows these rules:

- Manual pause persists across selection, hover, focus, visibility, and motion changes; an active visible morph may finish.
- Hover on the glyph holds autoplay. Click, tap, or keyboard activation advances while preserving playback. Leaving the glyph resumes after a fresh interval when no other pause reason applies. Enter advances on press. Space advances on release after a press on that display. Losing focus or hiding the document cancels that press.
- Hidden/offscreen displays cancel their work and settle the selected target. Manual selection there is immediate. Returning waits a fresh interval instead of showing a partial shimmer.
- Reduced motion settles transitions, disables autoplay, and removes CSS hover enlargement/transitions.
- Destroy removes owned DOM, timers, animation frames, listeners, and observers; repeated destruction and later controls are inert.

These scheduling rules deliberately harden the portfolio's hover/hidden-tab quirks; glyph sampling, settled output, shimmer geometry, and default timing remain unchanged.

## Styling and errors

Set `--nanodes-font-mono`, `--nanodes-font-size` (responsive cap), and `--nanodes-glow-radius` on the host. Static text also uses `--nanodes-accent-text` and `--nanodes-accent`. Mounted frame colors are set through `--nanodes-color`. Defaults preserve the source treatment, with font appearance varying across systems. Hosts can customize the glyph's keyboard focus indicator through `.nanodes-glyph:focus-visible`. The badge follows the host's CSS `color-scheme` and highlights its tap target on keyboard focus. Set `--nanodes-branding-hover` to match the host's control hover background and `--nanodes-branding-inset` to set the preferred distance from the display edges. The inset defaults to 26 px and decreases as needed to fit the badge in compact displays.

Grid dimensions are integers from 1–512. Glyph spacing, line gaps, and node gaps allow 0–512. Empty text intentionally produces blank glyph rows; empty sequences/nodes and blank accessible labels are errors. Unsupported glyphs become spaces unless strict mode is selected. Overflows, invalid dimensions/options/selections, malformed path command groups, and SVG paths with no filled area in the sampling space fail explicitly. Colors are validated when mounted. Missing browser/Canvas capabilities fail without attaching a display. The path sampler is not a general SVG renderer.

## Website development

The landing page and playground live in `site/`, an independent Next.js App Router app. Its website dependencies stay separate from the library. The site consumes the compiled local library and self-hosts its fonts.

Use Node.js 24 and npm. The [development guide](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/development.md#setup) covers setup and local commands; [architecture](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/architecture.md#website) explains how the website uses the compiled library.

Vercel deploys the static export at [nanodes.vercel.app](https://nanodes.vercel.app). The project uses the repository root and the install/build/output settings in `vercel.json`: install both lockfiles, build the library and website, then serve `site/out/`. Pushes to `main` deploy production; other branches create previews. `SITE_URL` sets the canonical origin and defaults to the package homepage. Keep it set to the production URL for both production and preview builds.

The README, npm page, and link previews share the website’s glyph wordmark/social image; the favicon and inline mark use the same block-letter N. The site self-hosts Space Grotesk and DM Sans from Fontsource’s OFL-licensed packages. Website assets are not included in the npm tarball.

## Verification and development

From a repository checkout, after following the setup guide:

```sh
npm run verify
```

CI uses the same command to run generation and display tests, inspect the package contents, and build the production website with TypeScript checking. See the [verification guide](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/development.md#verification) for targeted checks and manual interaction review.

Contributor setup, work loops, and handoffs are in the [development guide](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/development.md). See [architecture](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/architecture.md) for the current system and [the roadmap](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/roadmap.md) for product priorities and release history. Host entrance effects, background dots, and portfolio integration remain separate from the library.

## License

[MIT](https://github.com/Kashif-Rezwi/nanodes/blob/main/LICENSE). The package contains the portfolio-derived block alphabet and glyph renderer; portfolio technology-brand paths and website font assets are not distributed. Consumers supply and license their own SVG paths.
