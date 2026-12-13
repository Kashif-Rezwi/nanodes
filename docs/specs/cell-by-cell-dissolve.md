# Cell-by-cell dissolve and transition discovery

## Goal

Find transitions that make sense for Nanodes' glyph grid. Start by comparing ways to dissolve one frame into the next cell by cell, then find which other effects are distinct enough to earn a preset. The first deliverable is a ranked shortlist grounded in a side-by-side motion study. The first implementation targets one new preset after review.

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

## Discovery plan

1. **Build the reference inventory.** Expand the scan across the families above. Record the visual purpose, example source, possible grid implementation, and why each idea advances or drops out. Group directions and timing variations under the same effect. Stop when additional references are repeating known families and the shortlist represents the distinct effects that fit the renderer.
2. **Create a local comparison inside `site/`.** Use the same prepared frame pair, progress, duration, color, grid, and font for each lane. Provide replay, a progress scrubber, and a rapid retarget action. Start with 320 ms and compare 160 ms and 640 ms. Use text-to-text, SVG-to-SVG, and text/SVG compositions, including a related pair with many shared cells, a sparse pair, and a dense pair. Compare narrow and wide grids. Test color changes separately so the color update does not sway the motion comparison.
3. **Rank the results.** First check exact final output, stable geometry, deterministic dissolve, interruption from the visible glyphs, and reduced motion. For candidates that pass, score readability (30%), motion quality (25%), distinction from Shimmer and from each other (20%), runtime cost (15%), and usefulness across the sample types (10%). Review single transitions and repeated playback for distracting patterns, clumping, or abrupt timing. Measure dropped frames and main-thread work relative to Shimmer on the same typical and large grids, including a throttled run and multiple visible displays. Include the browser, machine, grid sizes, and sample durations with the results.
4. **Review the recommendation.** Share the playable comparison, a small set of matching captures, and the ranked results with reasons to ship, defer, or drop each family. Agree on the first effect and its name, timing, and API surface before production implementation. Start with one preset and the existing Duration control. Add further presets based on distinct use cases demonstrated in the study.

## Implementation plan after selection

1. Implement the selected effect in [the transition engine](../../src/transition.ts) through [the display lifecycle](../../src/display.ts). Preserve Shimmer as the default and None as immediate. Use one cancellable animation per display. Compute thresholds on first use so static or reduced-motion displays skip that work.
2. Add the agreed transition to the public TypeScript contract, option validation, and `setTransition()`. Connect it to the [playground Animation control](../../site/lib/playground/controlRegistry.ts) and [Copy code](../../site/lib/playground/code.ts). Document the behavior and the minimum package version that supports the new value. Coordinate availability of the generated example with that version. Verify selected-frame PNG continues to use the settled target even during motion.
3. Run the package and editor verification below. Record the results here before moving to raster input.

## Acceptance and verification

- [ ] The discovery comparison presents a ranked shortlist with scores, captures, and reasons. The chosen dissolve reads clearly on mixed, sparse, and dense examples and has a distinct visual role beside Shimmer.
- [ ] For the selected dissolve, exact source and target rows bookend the effect. At fixed progress the same inputs produce the same output. Shared cells stay fixed, and the count of cells that have reached the target never goes backward during an uninterrupted transition. Cover these invariants with focused tests and compare normal and stretched durations visually.
- [ ] When a transition is interrupted, the next one starts from the currently visible glyphs and only the latest target settles. Check fast Next/Previous input, autoplay intervals shorter than duration, switching to None and other modes, motion preference changes, offscreen or hidden tabs, and destroy during playback. Zero duration and reduced motion settle immediately.
- [ ] Keyboard, pointer, emulated touch, frame labels, and focus work with both display variants. Verify at 320 px and desktop widths. Exercise the Animation control, exported JavaScript in a clean consumer with the matching package version, and a PNG download during and after a transition. Compare the two PNGs for the same selected frame.
- [ ] Keep one artwork node per display, no per-cell DOM, and zero runtime or peer dependencies. Compare typical and large-grid frame times against Shimmer under the same conditions and investigate any repeatable regression before approval. Run `npm run verify` under Node 24 and the built editor suite in Chromium, Firefox, and WebKit using the [verification guide](../development.md#verification).

## Risks and rollback

Scattered cells can make thin strokes unreadable mid-transition. Ordered masks can accent the grid at small sizes. Grouped masks can jump if many changed cells share a threshold. Repeated loop playback can make any of these effects more distracting. Record those cases in the comparison before choosing a preset. If the candidate fails verification before release, remove its option, implementation, and editor entry together.
