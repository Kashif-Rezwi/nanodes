<!-- ai-dev-workflow:managed v1 -->
# Architecture

Nanodes converts text and filled SVG path silhouettes into rectangular glyph frames, then displays those frames through one DOM controller and transition implementation. The library uses native web APIs with zero runtime or framework peer dependencies. Public API details and option defaults are in the [README](../README.md#prepare-content); [development](development.md) covers setup and verification.

## Data flow and modules

```text
TextNode → text.ts ─┐
                   ├→ frames.ts → GlyphFrame[] → display.ts → owned DOM / CSS
SvgNode  → svg.ts ──┘                                  └→ transition.ts
```

- [src/index.ts](../src/index.ts) is the public export boundary.
- [src/types.ts](../src/types.ts) defines text/SVG nodes, scenes, prepared frames, display options, and controller methods.
- [src/text.ts](../src/text.ts) owns the block alphabet, line layout, spacing, wrapping, and the optical-top-row text helper. It needs no browser globals.
- [src/svg.ts](../src/svg.ts) samples path silhouettes with detached Canvas 2D surfaces and Path2D. It preserves the original 8× supersampling and opacity-to-glyph mapping.
- [src/frames.ts](../src/frames.ts) validates scenes, stacks text/SVG nodes with a glyph-row gap, and pads the sequence into a shared rectangular grid. It creates a sampler lazily and reuses its canvases within that preparation call.
- [src/validation.ts](../src/validation.ts) checks shared input boundaries; [src/path.ts](../src/path.ts) validates path command groups before sampling; [src/display-options.ts](../src/display-options.ts) validates frames and mounting options.
- [src/display.ts](../src/display.ts) owns an instance's DOM, selected frame, playback reasons, event listeners, and cleanup.
- [src/transition.ts](../src/transition.ts) implements the diagonal shimmer with elapsed time, a lazily cached wave grid, and exact target assignment at completion. Instant changes bypass it.
- [src/styles.css](../src/styles.css) supplies prefixed text/image treatments, responsive sizing, glow, hover enlargement, and reduced-motion styles.

## Preparation contracts

- A `Scene` has a meaningful accessible label, optional color, and one or more text/SVG nodes. `prepareFrames` defaults to 38 columns, stacks nodes, and bottom-pads scenes to a shared height; explicit rows form a hard boundary.
- Text nodes support alignment, letter/line spacing, line breaks, glyph-boundary wrapping, and blank/error handling for unsupported characters. Raw text nodes use two rows per logical line.
- `prepareTextFrame` preserves the original 76-column preset with a blank optical top row. `prepareImageFrames` expresses the original 38 × 17 silhouette/caption preset through the shared composer.
- Importing the library, preparing text-only scenes, and using the text helper work without browser globals. SVG preparation needs a browser document with Canvas 2D and Path2D; mounting also needs browser DOM, requestAnimationFrame, matchMedia, and CSS color validation.
- Validate node data before allocating canvases. Reject invalid dimensions, paths, and overflowing content rather than silently clipping the glyph grid. SVG scaling can still crop the silhouette inside its fixed raster; the sampler is not a general SVG document renderer.

## Display contracts

`mountDisplay` snapshots prepared frames and options, creates owned DOM inside a caller-owned host, and returns `next`, `show`, `play`, `pause`, `setTransition`, and `destroy`. Framework lifecycle examples are in the [integration guide](integrations.md).

- Default shimmer duration is 320 ms and autoplay interval is 3,400 ms. The wave uses 65% horizontal and 35% vertical threshold weights. Interruptions start from the currently visible frame.
- Manual pause persists across events. Hover and keyboard focus hold autoplay; hidden/offscreen displays settle and suspend work. Resuming waits a fresh interval. Reduced motion settles transitions and disables autoplay.
- Interactive sequences support click, Enter, and Space. Accessible labels describe the settled content; shimmer characters are hidden from assistive technology.
- `setTransition` preserves selection; switching to instant mode settles an active morph. `destroy` removes owned DOM, timers, animation frames, listeners, and observers, and is safe to repeat.
- The host controls layout, font sizing, and glow through scoped CSS variables. Preserve source dimensions and established visual output; fonts and rasterization can vary across environments.

## Website

The independent `site/` Next.js App Router app is statically exported. Its React, Mantine, and font dependencies stay in the website manifest and are not library runtime dependencies.

- `site/app/` contains landing content, global styles, metadata, the favicon, social image, robots, and sitemap routes.
- `site/components/glyph-display.tsx` mounts the compiled library after client mount and destroys its display during cleanup. `site/components/playground.tsx` supplies text, SVG-only, and SVG + text controls.
- The website reuses two bounded SVG frame sets. Playback and transition changes update the controller without resampling or remounting; content changes rebuild the display.
- The static wordmark uses pure text preparation; the social card renders those same glyph rows as vectors. The favicon and inline mark share the block-letter N design.
- Original geometric samples live in `site/lib/content.ts`. Keep portfolio technology-brand paths out of the package; consumers supply and license their own paths.
- The website resolves `nanodes` to local `dist/` through its TypeScript alias. Library compilation precedes website start/check/build. The website remains the only playground; it is not part of the npm artifact.

## Build and distribution

`scripts/build.mjs` compiles strict TypeScript into ES modules and declarations, then copies the library stylesheet. `dist/` is generated output. Both root and website dependency versions are controlled by their own npm lockfiles.

`package.json` exposes the ESM/types entry and `nanodes/styles.css`. Its file allowlist ships `dist/`, the changelog, and the consumer integration guide, alongside npm's standard package metadata, README, and license. Internal workflow documents, website assets, tests, and development tools stay outside the package. `prepack` rebuilds before packing.

`tests/` contains the four generation checks. `scripts/serve.mjs` serves their local browser fixture on port 4173. CI installs both dependency sets and Chromium, then runs the checks described in [development](development.md#verification). Vercel serves only the static `site/out/` output; production website configuration is documented in the [README](../README.md#website-development).

Keep this boundary small. Custom elements, framework wrappers, workers, GPU rendering, richer scene graphs, and raster-image sampling need an actual product requirement before extending the architecture.
