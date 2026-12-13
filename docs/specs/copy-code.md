# Copy code

## Goal and scope

Copy the validated sequence as JavaScript or as a component for React, Astro, Vue, or Svelte. The [playback and code formats specification](playback-and-code-formats.md) records the current behavior and verification. The original browser-module checks below are historical.

## Acceptance criteria

- A persistent **Copy code** button sits in its own footer at the bottom of the right-hand inspector, after Frame, Animation, Appearance, and Advanced. It stays outside the disclosures and the heading. Its quieter count and copy feedback describe the full sequence; its accessible description says it includes the settings. It works by keyboard at narrow widths, and invalid, missing, or pending previews cannot export cached art.
- The format selector sits to the right of **Copy code** at desktop and phone widths. Both controls have an accessible name and a 44 px minimum hit height.
- A clean npm consumer can mount and destroy the example. Mixed SVG and text, gaps, centering, labels, color-only edits, timing and styles match the editor.
- A single frame stays static. A sequence starts at frame one like Play, respects reduced motion and holds, and stops at the last frame unless Loop is on.

## Decision and constraints

Export editable public scenes with per-frame preparation and the editor's outer SVG trim and grid centering. All formats use the package's public playback controller and stylesheet. Keep local validation and debounced remounts in the editor.

## Plan

1. Expose current validated artwork in useNanodesDisplay. Build the module in site/lib/playground and link the existing recipes from the installation example.
2. Exercise copy and invalidation in the built editor suite. Run site:check, site:build and a clean registry consumer in Chromium. Review the diff against the acceptance criteria.

## Risks and rollback

Watch for drift between generated and editor layout or playback. Remove the inspector action and generator to revert. Keep the validation gate for PNG.

## Initial generator verification before layout review

- Node 24.14.1, `npm run site:check` and `npm run site:build` passed. `npx playwright test --config site/tests/playwright.config.mjs` passed 15/15 in Chromium. The focused Copy code rerun also passed with the clock frozen during pending validation, keyboard activation at 320 px, reduced motion, invalid non-selected draft and color-only edits.
- A temporary npm install of nanodes@0.1.3 and esbuild bundled the actual clipboard output. Chromium compared every glyph row, accessible name, color, size and glow against three settled previews (custom SVG, unequal gaps, multiline text, letter and line spacing, Auto height). A 600 ms interval and 90 ms transition, Loop off at end, Enter, reduced motion, Space, one static frame and destroy passed.
- Reviewed the diff and new files. No package changes. The host uses responsive package sizing, so available space and system fonts can change physical dimensions.

## Control checks

The initial Chromium harness compared all 25 controls with real clipboard output bundled against the clean registry install. Five configurations passed. These results describe the code generator, which was unchanged by the subsequent two-action layout.

| Control | Evidence |
| --- | --- |
| mode | Composed, SVG only and text only in one ordered sequence |
| preset | Database path and title, original Spark and Orbit in the earlier check |
| path | Custom triangle and rectangle, malformed path rejected |
| scale | 0.5, 0.8, 1.3 and 1.4 reflected in sampled rows |
| text | Multiline caption, explicit blank line and wrapped body |
| align | Right caption, left body and centered originals |
| color | Custom orange and mint, default lilac and CSS-only changes |
| columns | Every line measured 46 or 52 cells |
| height | Fixed and Auto matched the editor across all frames |
| rows | 25 and default 20, overflow blocked |
| autoplay | Off held, on started in the consumer, reduced motion held |
| branding | Badge link present and absent |
| letterSpacing | 0, 2 and 3 column gaps |
| lineGap | 0, 2 and 3 rows |
| nodeGap | 0 and 4 rows in one design |
| wrap | Long text blocked when off and split when on |
| label | Override with punctuation and Unicode, generated labels and role suffixes |
| transition | Shimmer intermediate rows vs immediate None |
| duration | 210 ms in progress at 95 ms and settled by 455 ms, 0 immediate |
| interval | 550 ms, held at 330 ms and advanced by 930 ms, subsequent 550 ms steps |
| loop | Timed and manual wrapping on, final-frame hold off |
| advanceOnClick | Enter, Space and pointer, inert image role when off |
| variant | Image and Text display classes and grids |
| glyphSize | Computed 6, 11 and 12 px |
| glowRadius | CSS variable 0, 5 and 6 px |

The first hover check exposed a missed hold in the original generated playback. Tracking pointer entry and exit explicitly fixed it. Retesting covered hover, focus, offscreen, reduced motion, end-state input and teardown. That version supplied its own autoplay and activation. The current exports delegate these to the package. Code starts at frame one and exports the design rather than editor history or parked drafts.

The final Chromium rerun also passed a simulated document visibility change. Firefox 159 and WebKit 27.2 ran the bundled clipboard payload with all three frame modes, keyboard advance under reduced motion and cleanup. Those two engines used clipboard interception. Chromium used browser clipboard permissions for the consumer comparisons. The [framework recipes](https://github.com/Kashif-Rezwi/nanodes/blob/main/docs/integrations.md) returned HTTP 200. Individual framework builds were outside this JavaScript export check.

## Initial heading-layout verification (superseded)

- This historical pass covered the original heading action, singular and plural counts and confirmations, full-sequence order while frame two was selected, blocked clipboard, pending validation, invalid frames and the moved installation link. The heading placement is no longer part of the current UI; see the final footer verification below.
- Chromium registry-consumer checks from the two-action layout passed all five configurations in the control table, mixed-sequence playback, reduced motion, static output, and cleanup against nanodes@0.1.3. No generator changes were required.
- The current footer placement is checked in [final layout verification](static-export.md#final-layout-verification).
