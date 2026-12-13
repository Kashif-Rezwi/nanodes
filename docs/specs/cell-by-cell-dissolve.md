# Cell-by-cell dissolve and transition discovery

## Goal

The discovery work compared ways to dissolve one frame into the next cell by cell, measuring readability and performance in a side-by-side study. The playground includes all three selected dissolves in the Animation section.

## Scope

The study covers transitions between prepared frames. Keep implementation within the existing display and playground until measurements show a concrete need for a different renderer. Raster input, use-case demos, and launch work have their own milestones in the [v2 plan](v2-phase.md).

## Reference scan

Record the source, the visible motion, what determines the order of change, and how that idea could work on a rectangular glyph grid. Use original Nanodes content and code for comparisons.

| Family | References and ideas to explore |
| --- | --- |
| Scattered dissolve | Compare shuffled individual cells, clustered noise, and larger groups of cells. Start with Block Dissolve, Noise Dissolve, and RandomSquares. [After Effects](https://helpx.adobe.com/after-effects/desktop/apply-effects-and-animation-presets/list-of-effects/transition-effects.html), [Fusion manual](https://documents.blackmagicdesign.com/UserManuals/Fusion18_Manual.pdf#page=65), [GL Transitions](https://github.com/gl-transitions/gl-transitions/blob/master/packages/gl-transitions/README.md) |
| Ordered dissolve | Use the repeating thresholds of a Bayer matrix to reveal cells in a predictable pattern. Check whether the pattern is pleasing or too visible on small grids. [Aseprite ordered dithering](https://aseprite.org/api/command/ChangePixelFormat) |
| Spatial stagger and wipes | Explore a row or column sweep, center-out ripple, edge-in reveal, iris, and split or blind reveal. Compare timing distributions after choosing a geometry. [GSAP staggers](https://gsap.com/resources/getting-started/Staggers/), [Motion grid stagger](https://motion.dev/docs/stagger), [Anime.js grid stagger](https://animejs.com/documentation/utilities/stagger/stagger-parameters/stagger-grid/), [After Effects](https://helpx.adobe.com/after-effects/desktop/apply-effects-and-animation-presets/list-of-effects/transition-effects.html) |
| Luminance and opacity | Consider using block density as a proxy for luminance to order the reveal. Compare the idea with a conventional whole-frame crossfade, which would composite two layers. [After Effects Gradient Wipe](https://helpx.adobe.com/after-effects/desktop/apply-effects-and-animation-presets/list-of-effects/transition-effects.html), [DaVinci Resolve guide](https://documents.blackmagicdesign.com/UserManuals/DaVinci-Resolve-20-Beginners-Guide.pdf#page=136) |
| Matched shapes and movement | Consider keeping shared cells anchored when matching icons change. Record slide, push, and path morph as higher-cost reference families for effects that move shapes or need vector data. [Apple SF Symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols/), [Fusion manual](https://documents.blackmagicdesign.com/UserManuals/Fusion21_Manual.pdf#page=174), [GSAP MorphSVG](https://gsap.com/docs/v3/Plugins/MorphSVGPlugin/) |
| Distortion and texture | Look at displaced strips, temporary glyph substitutions, and changes in the size of grouped cells. Compare with Shimmer's existing glyph substitutions to see whether any candidate adds a distinct visual result. [After Effects](https://helpx.adobe.com/after-effects/desktop/apply-effects-and-animation-presets/list-of-effects/transition-effects.html), [GL Transitions](https://github.com/gl-transitions/gl-transitions/blob/master/packages/gl-transitions/README.md) |

## Approaches to compare

Start the dissolve study with three variants. Each changed cell switches once from its source glyph to its target glyph, including changes to or from a blank. Identical cells stay fixed. Test linear progress first so timing does not obscure the effect of the reveal order.

| Variant | What to look for |
| --- | --- |
| Seeded scatter | Assign a stable shuffled order to changed cells. Look for a quiet, even transfer and check small shapes for clumps or a late straggler. |
| Ordered dither | Apply a small Bayer threshold matrix. Look for even distribution and check for distracting checkerboard patterns or synchronized bands. |
| Clustered dissolve | Group neighboring cells through a fixed noise pattern or tile order. Look for shapes that stay legible longer and check whether tile boundaries look too coarse. |

Compare the three with Shimmer, None, a directional sweep, and a center-out ripple. Try density-based reveal or split wipes in the same study if the core comparisons leave a distinct use case uncovered. Effects that need overlapping layers, vector interpolation, or shader rendering can stay in the inventory with their costs recorded. The recommendation for the first prototype is to compute a cell's switch point on the prepared grid and reuse the existing elapsed-time animation and `<pre>` output. This keeps the candidate usable on text and sampled SVG frames with one display lifecycle. Compare the more complex approaches only where a study result justifies that cost.

## Original discovery plan

1. **Build the reference inventory.** Expand the scan across the families above. Record the visual purpose, example source, possible grid implementation, and why each idea advances or drops out. Group directions and timing variations under the same effect. Stop when additional references are repeating known families and the shortlist represents the distinct effects that fit the renderer.
2. **Create a local comparison inside `site/`.** Use the same prepared frame pair, progress, duration, color, grid, and font for each lane. Provide replay, a progress scrubber, and a rapid retarget action. Start with 320 ms and compare 160 ms and 640 ms. Use text-to-text, SVG-to-SVG, and text/SVG compositions, including a related pair with many shared cells, a sparse pair, and a dense pair. Compare narrow and wide grids. Test color changes separately so the color update does not sway the motion comparison.
3. **Rank the results.** First check exact final output, stable geometry, deterministic dissolve, interruption from the visible glyphs, and reduced motion. For candidates that pass, score readability (30%), motion quality (25%), distinction from Shimmer and from each other (20%), runtime cost (15%), and usefulness across the sample types (10%). Review single transitions and repeated playback for distracting patterns, clumping, or abrupt timing. Measure dropped frames and main-thread work relative to Shimmer on the same typical and large grids, including a throttled run and multiple visible displays. Include the browser, machine, grid sizes, and sample durations with the results.
4. **Review the recommendation.** Share the playable comparison, a small set of matching captures, and the ranked results with reasons to ship, defer, or drop each family. Agree on the selected presets and their names and API values. Use the existing Duration control.

## Study results

The temporary comparison page tested three dissolve variants against Shimmer and None using four samples and three grid sizes. It used a shared scrubber and durations of 160, 320, and 640 ms. Retargeting began at each lane's current visible glyphs. The examples used one color to isolate motion. The comparison page has been removed from the site, and its results are recorded below.

The scores below are a design assessment of this study. Each dimension uses a 1–5 scale. The total applies the weights in the discovery plan.

| Rank | Candidate | Readability | Motion | Distinction | Runtime | Versatility | Total | Finding |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | Seeded scatter | 4 | 5 | 4 | 5 | 5 | 90 | The most even change across mixed and dense samples. Existing shared cells anchor the digits and artwork. Sparse changes can still feel like a quick step. |
| 2 | Clustered dissolve | 4 | 3 | 5 | 5 | 3 | 80 | A distinct mosaic on icons. Tiles changed up to half of the changed cells in a single progress step on the sparse digit pair. |
| 3 | Ordered dither | 2 | 3 | 5 | 5 | 3 | 68 | A deliberate pixel-art texture. At halfway the repeating grid dominates the mixed silhouette and breaks up the caption. |

**Initial recommendation:** Seeded scatter was the strongest general-purpose candidate. Clustered dissolve suited a more pronounced mosaic treatment. Ordered dither suited an explicitly retro style. Review approved all three for the Animation section.

### Study verification

- Compared four sample pairs across 32 × 24, 52 × 20, and 96 × 40 grids. All five lanes matched the exact source and target. All three dissolves held shared cells fixed and advanced monotonically at every integer percentage. The seekable Shimmer lane matched the package renderer at 25%, 50%, 75%, and 100% with random input held constant. At scrub position zero the study explicitly shows the source.
- Chromium 159, Firefox 159, and WebKit 27.2 each passed the 12 sample/grid combinations and the playback and layout checks. Checked the 160, 320, and 640 ms playback options, retargeting from visible glyphs, immediate reduced-motion settling, keyboard focus, and page widths of 320, 768, 1024, and 1440 px. Node 24.14.1 passed `npm run site:build`, including TypeScript checking and static export.
- Measured Chromium 159 on arm64 macOS 27.0 with three visible copies of each mode, three 640 ms mixed-sample passes per mode. The table reports the 95th percentile of JavaScript rendering and text updates per animation callback. Across all runs, none of the measured callback gaps exceeded 1.5× the 16.7 ms baseline. These are local headless measurements. They do not establish results on physical phones or the cost of the final library integration.

| Grid / CPU | Shimmer | Scatter | Dither | Cluster | None |
| --- | ---: | ---: | ---: | ---: | ---: |
| 52 × 20 / normal | 0.3 ms | 0.2 ms | 0.1 ms | 0.3 ms | 0.1 ms |
| 96 × 40 / normal | 0.4 ms | 0.3 ms | 0.4 ms | 0.3 ms | 0.1 ms |
| 96 × 40 / 4× throttle | 0.6 ms | 0.6 ms | 0.5 ms | 0.5 ms | 0.1 ms |

## Implementation plan after selection

The implementation includes all three presets from the study. Use the existing inspector select component in Animation and the existing duration control. The public option values are `scatter`, `dither`, and `cluster`.

1. Implement the three presets in [the transition engine](../../src/transition.ts) through [the display lifecycle](../../src/display.ts). Preserve Shimmer as the default and None as immediate. Use one cancellable animation per display. Compute thresholds on demand so static or reduced-motion displays skip that work.
2. Add the presets to the public TypeScript contract, option validation, `setTransition()`, and the [playground Animation control](../../site/lib/playground/controlRegistry.ts). [Copy code](../../site/lib/playground/code.ts) carries the chosen value and documents the package requirement. Verify it against a locally packed build before the package release. Verify selected-frame PNG uses the settled target even during motion.
3. Run the package and editor verification below. Record the results here before moving to raster input.

## Acceptance and verification

- [x] The discovery comparison produced a ranked shortlist with scores, captures, and reasons based on mixed, sparse, and dense examples.
- [x] Each dissolve starts and ends on the exact frame. Shared cells stay fixed, and changed cells settle on the target in a repeatable order after their temporary symbols.
- [x] The next transition starts from the currently visible glyphs on interruption. Switching to None, zero duration, hiding the document, and reduced motion settle the target. Destroy cancels pending work.
- [x] The Animation control, keyboard and pointer navigation, emulated touch, PNG, and copied JavaScript work with the selected preset. The same selected frame exports identical PNG bytes during and after motion.
- [x] One persistent artwork node per display, at most three temporary opacity layers during playback, and zero runtime or peer dependencies. Compare typical and large grids against Shimmer and run the [package and browser verification](../development.md#verification).

## Implementation verification

- Node 24.14.1 passed `npm run verify` with 3 Node tests, 8 Chromium package tests, the 28-file package dry run, and the static website build. The final built editor suite passed 60/60 in Chromium, Firefox, and WebKit, including all five dropdown choices, the existing default and reset, 320 px width, and per-preset PNG and Copy code checks.
- A Chromium check mounted the package on 52 × 20, 96 × 40, and 512 × 512 grids. All three dissolve outputs matched the study at 41 progress samples per grid. A 200 ms autoplay interval interrupted 640 ms transitions from the visible cells. Pausing let the latest target settle. Hiding the document settled immediately and cleared the scheduled animation callback.
- For three simultaneous displays, the 96 × 40 preset setup took up to 0.9 ms across two headless Chromium passes. At the 512 × 512 stress limit, one display took 13.5–25.7 ms to prepare a dissolve. Shimmer took 5.8–6.2 ms to prepare that grid. The 95th-percentile callback for the dissolves there was 1.3–3.2 ms versus 8.6–10.2 ms for Shimmer. Callback timings include glyph generation and the DOM text write. They exclude layout and paint.
- Chromium touch emulation exercised all three presets in Image and Text display styles. Each actual clipboard payload bundled and ran in a separate consumer using a locally installed `npm pack` tarball. The consumer matched the playground's exact endpoints, produced intermediate glyphs, and cleaned up. The published `0.1.3` build predates the three values. Publish a compatible package before making the new controls available on the public site. Physical-device testing was outside this check.

## Risks and rollback

Scattered cells can make thin strokes unreadable mid-transition. Ordered masks can accent the grid at small sizes. Grouped masks can jump if many changed cells share a threshold. Repeated loop playback can make any of these effects more distracting. Record those cases in the comparison before choosing a preset. If the candidate fails verification before release, remove its option, implementation, and editor entry together.

## Motion refinement after visual review

The original study compared hard switches. The follow-up review found steady frame timing on the mixed starter and noticeable visual steps, especially the repeated dither phases and simultaneous tile changes. The playground now fades individual changing glyphs through the handoff. Neighboring handoffs overlap in time. Shared glyphs stay steady and retargeting starts from the visible glyphs and their current intensity.

Ordered dither offsets each tile within its Bayer phase. Clustered dissolve staggers cells within each tile, including when only a few cells change. All three dissolves briefly show a temporary symbol as each changed cell swaps to the target. The effect follows each preset's reveal order, with no separate animation pass or setting. For durations below 80 ms or grids above 4,096 cells, the staggered switch keeps the temporary symbol and skips the opacity layers. Short transitions widen the symbol window to give a 60 Hz paint time to sample it. A frame delay that spans the remaining duration still settles directly on the target.

The fade uses three temporary text layers at 50%, 75%, and full opacity, sharing the persistent artwork's CSS color. Retargeting keeps the current glyphs and opacity. When switching from a dissolve to Shimmer mid-transition, the first paint holds the visible state and the next paints restore full opacity over 40 ms. Settling, reduced motion, and teardown remove the layers.

Try the presets in the playground by choosing a transition and using Next frame or Play.

Node 24.14.1 passed `npm run verify` with 4 Node tests, 8 package browser tests, the package dry run, and the static website build. The built editor suite passed 60/60 across Chromium, Firefox, and WebKit. The live Chromium check verified alignment for all three presets, both display styles, and 320 and 1440 px widths. A normal-speed capture of the mixed starter had frame callback gaps up to 16.8 ms on that machine. This check measures the local preview, with no physical-device performance run.

After integrating the temporary symbols, `npm run verify` and the 60-test browser suite passed again. Tests check that the symbols appear in changed cells, retargeting carries the visible glyphs and opacity, reduced motion settles immediately, and PNG uses the settled frame. In Chromium, copied snippets for all three presets bundled with a clean install of the local tarball. Keyboard and automatic playback showed the temporary glyphs, matched the exact settled preview, stopped at the final frame with Loop off, and cleaned up on destroy.

### Rendering and interruption follow-up

- Node 24.14.1 passed `npm run verify` with six Node tests, eight package browser tests, a 30-file package dry run, and the static site build. The built playground passed all 60 tests across Chromium, Firefox, and WebKit. A targeted browser check confirmed that all three dissolves preserve the visible paint on interruption by Shimmer, release the temporary layers after the recovery, and keep artwork aligned in both display styles.
- The 60 Hz timing test sampled a single changed cell at 40, 60, 79, 80, 81, and 100 ms. All three presets showed a temporary symbol and reached the exact target. A sparse-grid test verified that Clustered dissolve keeps a distinct staggered order.
- In headless Chromium 159 with 4× CPU throttling, three simultaneous 64 × 64 displays ran three 640 ms advances per preset. The 95th-percentile combined callback cost fell from 8.8–9.8 ms to 1.7–2.0 ms for the dissolves. The longest measured frame gap was 16.8 ms in the follow-up. This run used desktop emulation with no physical-device measurements.
- Fresh clipboard payloads for all three presets passed in a clean consumer of the locally packed build. Both keyboard and automatic playback showed temporary symbols, reached the exact target frames, stopped with Loop off, and removed the display on teardown.

### Final cleanup verification

- Changes to or from a custom frame containing surrogate code units settle immediately, preserving the exact glyph string. Other frame pairs in the same sequence retain their configured transition. Layer creation and painting use one opacity palette, and the display test checks for overlay removal and full artwork opacity at the moment a dissolve settles.
- Node 24.14.1 passed `npm run verify` with six Node tests, nine package browser tests, the 30-file package dry run, and the production site build. Both focused display tests passed in Chromium, Firefox, and WebKit, and the built playground passed all 60 tests across those engines.
- Fresh clipboard payloads for Seeded scatter, Ordered dither, and Clustered dissolve ran in a separate consumer using a locally packed build. Chromium verified keyboard and automatic playback, embedded temporary symbols, exact settled frames, Loop off, and teardown for each.
- The repeated 4× CPU throttle check in headless Chromium timed three simultaneous 64 × 64 displays. Dissolve callbacks used 2.1–2.6 ms at the 95th percentile, up from 1.7–2.0 ms in the preceding run. The longest measured frame gap was 16.8 ms in both runs.

### Comparison page removal

Node 24.14.1 passed `npm run site:build`. The static export contains no comparison page or study assets. The former route and its HTML variants return 404 from the local static server. All 60 built playground tests passed in Chromium, Firefox, and WebKit, including the three dissolve presets, keyboard playback, Copy code, and PNG export.
