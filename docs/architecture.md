# Architecture

Nanodes converts text and filled SVG path silhouettes into rectangular glyph frames, then displays them through one DOM controller and transition implementation. The [README](../README.md#prepare-content) is the public API/defaults reference; [development](development.md) covers setup and verification.

## Data flow and modules

```text
TextNode → text.ts ─┐
                   ├→ frames.ts → GlyphFrame[] → display.ts → owned DOM / CSS
SvgNode  → svg.ts ──┘                                  └→ transition.ts
```

- [src/index.ts](../src/index.ts) is the public export boundary; [src/types.ts](../src/types.ts) defines nodes, scenes, frames, options, and controller contracts.
- [src/text.ts](../src/text.ts) owns the alphabet, line layout, and optical-top-row helper. It needs no browser globals.
- [src/svg.ts](../src/svg.ts) samples silhouettes through detached Canvas 2D surfaces and Path2D, preserving the original supersampling and opacity-to-glyph mapping.
- [src/frames.ts](../src/frames.ts) stacks nodes and pads a sequence into one rectangular grid. It creates the SVG sampler lazily and reuses its canvases within that preparation call.
- [src/validation.ts](../src/validation.ts) checks shared input boundaries; [src/path.ts](../src/path.ts) validates path commands; [src/display-options.ts](../src/display-options.ts) validates frames and mounting options.
- [src/display.ts](../src/display.ts) owns instance DOM, selection, playback reasons, listeners, and cleanup.
- [src/transition.ts](../src/transition.ts) drives the diagonal shimmer and [cell dissolves](../src/dissolve.ts) with one elapsed-time animation per display. Shimmer caches its wave grid. Dissolves schedule the changed cells and retain the visible glyphs and opacity in the transition state. [src/handoff.ts](../src/handoff.ts) paints the three opacity levels in temporary text layers that share the normal artwork's frame color. The display settles on the exact target.
- [src/styles.css](../src/styles.css) supplies prefixed text/image treatments, responsive sizing, glow, hover enlargement, and reduced-motion styles.

## Preparation contracts

Text preparation and importing the library work without browser globals. SVG sampling requires a browser document with Canvas 2D and Path2D; mounting requires browser DOM and its animation/media/CSS APIs. Validate node data before allocating canvases, and fail clearly on invalid input or grid overflow.

The text and image helpers preserve the original presets through shared preparation code. Detailed node options, supported glyphs, dimensions, and sampler limitations are in the [README](../README.md#prepare-content). Historical sampling and wave geometry are recorded in the [visual baseline](roadmap.md#visual-baseline).

## Display contracts

The controller snapshots frames/options and owns only the DOM it creates inside the host. `destroy` removes owned DOM and scheduled work, listeners, and observers, and is safe to repeat. Framework lifecycle recipes are in the [integration guide](integrations.md).

The display root holds the glyph control and, by default, a sibling attribution link. Glyph events stay on the control and the badge uses native link activation. The badge embeds the site's block-letter N path. The distributed stylesheet owns its inset, padding, and hover and focus states.

Autoplay and looping are enabled by default. Glyph activation advances while preserving playback intent. Pointer hover holds the next advance, and leaving waits a fresh interval. Manual pause persists across events, while an active visible transition may finish. Hidden and offscreen displays settle and suspend work. Reduced motion settles transitions and suspends autoplay. Transition changes preserve selection, and interruptions start from the visible frame. Accessible labels describe content while shimmer characters remain hidden from assistive technology. Hosts supply layout and scoped styling variables.

## Website

The independent `site/` Next.js App Router app is statically exported. React, Mantine, and fonts are website dependencies; the library has zero runtime or framework peer dependencies.

- `site/app/` contains landing content, [cascade layer order](../site/app/layers.css), [design tokens](../site/app/tokens.css), layered [global styles](../site/app/globals.css) (`@layer mantine, tokens, base, library, primitives, sections`), metadata, icons, social image, robots, and sitemap routes.
- [Shared UI primitives](../site/components/ui/) use `ui-*` classes and read the root design tokens directly. The playground reads the same tokens and uses `pg-*` for editor-specific controls.
- The hero in [site/components/glyph-display.tsx](../site/components/glyph-display.tsx) autoplays a cached preset sequence and pairs glyph input with a synchronized transport dock. The package handles transition rendering, including reduced-motion settling. The playground in [site/components/playground.tsx](../site/components/playground.tsx) owns an ordered list of 1–24 drafts with stable IDs, roving-`tabindex` frame tabs, a responsive sticky preview stage at widths up to 880 px (static at heights up to 520 px), and a shared frame inspector.
- [Editor types](../site/lib/playground/types.ts) hold ordered content nodes with stable IDs. Changing mode parks inactive nodes so each mode retains its content. [History](../site/lib/playground-history.ts) records frame and settings edits along with their update strategy, coalescing rapid consecutive edits within 500 ms (up to 100 entries). Navigation updates selection without adding an undo entry.
- [The registry](../site/lib/playground/controlRegistry.ts) binds each control to a typed value, visibility rule, inspector section, tier, and update strategy. [The inspector](../site/components/playground/Inspector.tsx) renders matching descriptors through the shared UI primitives and [editor-specific controls](../site/components/playground/primitives/).
- [Frame preparation](../site/lib/playground.ts) validates each draft independently, caches its artwork and centers accepted frames on a common grid. An invalid draft may reuse its last successful artwork when it fits the current dimensions.
- [Raster preparation](../site/lib/playground/raster.ts) checks local PNG and JPEG headers before browser decoding, keeps bounded luminance and opacity samples, and fits raster frames to the editor grid. The README banner starter uses the same decoder and enters editor history after it loads. Sequence settings edits preserve pending user-image imports. The history reducer merges accepted raster results and sequence settings into the current design, protecting newer edits and the target frame identity.
- The [use-case gallery](specs/use-case-gallery.md) alternates the Portfolio and README previews on desktop. Portfolio renders its shared tech-stack starter with the package playback controller. The README preview is a transparent still of the settled Saturn glyph. Both use the landing demo's dotted surface and the existing starter loader, editor history, and confirmation dialog.
- [The display bridge](../site/components/playground/useNanodesDisplay.ts) applies color, size, and glow to the host and debounces preparation and mount edits by 80 ms. The website owns the playback clock and calls `show(index)` for each step. Glyph input, timed advances and transport share the editor selection. Glyph hover and [classified playground interactions](../site/components/playground/useFrameInteraction.ts) hold automatic advances. Enabled immediate controls restart the interval on activation or release. Text editing and open menus, pickers, or confirmations retain their hold until completion. Automatic advances restore inspector focus to the corresponding active control. The stable host reconciles hover when artwork is replaced. Sequence settings and validated remounts preserve the playback request, including queued replay. Interaction feedback is deferred past native input events. Pending or invalid preparation, raster imports, document visibility, intersection and motion preferences suspend the clock.
- The wordmark uses pure text preparation for its static fallback and browser-mounted animation. The social card renders text rows as vectors. The favicon and inline mark share the block-letter N.
- [Export actions](../site/components/playground/ExportActions.tsx) require a fully validated current revision. [Copy code](../site/lib/playground/code.ts) exports editable text and SVG scenes or the prepared frames of a raster sequence. The package handles playback for both. The top-right canvas button [downloads a numbered PNG](../site/lib/playground/banner.ts) using the selected frame's settled glyphs, current color and appearance settings.
- Geometric samples live in `site/lib/content.ts` and the playground model. Portfolio technology-brand paths are website assets shared by the live example and its editable starter.
- A TypeScript alias resolves `nanodes` to local `dist/`. Library compilation precedes website start/check/build. The website is the only playground and stays outside the npm package.

## Build and distribution

`scripts/build.mjs` compiles strict TypeScript to ESM/declarations and copies CSS into generated `dist/`. Root and website dependencies have separate npm lockfiles.

The package exports the ESM/types entry and `nanodes/styles.css`. Its allowlist ships `dist/`, the changelog, consumer integration guide, and README banner, alongside standard metadata, README, and license. Internal workflow files, website assets, and tests are excluded. `prepack` rebuilds for standalone packing.

The [README banner](assets/readme-banner.png) is a 1200 × 400 capture of two displays rendered with `prepareFrames()` and `mountDisplay()`. It uses a lavender `NANODES` text frame in a 29 × 2 grid and the blue [Spark silhouette](../README.md#prepare-content) with a centered `CREATE` caption in a 26 × 16 grid. Both displays use a still frame with branding disabled.

`scripts/serve.mjs` serves the library browser-test fixture and `dist/` on port 4173. With `--site`, it serves the built website on port 4174. CI uses the [shared verification command](development.md#verification). Vercel serves static `site/out/` using the root [vercel.json](../vercel.json) install, build and output settings. Pushes to `main` deploy production; other branches create previews. `SITE_URL` defaults to the package homepage and sets the canonical origin. Keep it set to the production URL for production and preview builds.

Extend the architecture for concrete product requirements; defer generic scene graphs, framework wrappers, workers, GPU rendering, and library-level raster sampling until needed.
