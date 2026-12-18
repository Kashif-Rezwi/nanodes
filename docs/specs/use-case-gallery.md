# Landing-page use-case gallery

## Goal

Show two ways to use Nanodes and let visitors open each example as a working design in the existing playground. Place the gallery between the landing-page introduction and the playground. The hero's existing playground shortcut still reaches the editor directly.

## Two examples

| Gallery section | Preview and starter | What opens in the playground |
| --- | --- | --- |
| **Portfolio hero** | A compact developer homepage with a live tech stack beside the hero headline or above it in narrow mockups. TypeScript, JavaScript, React, Node.js, and MongoDB each pair a color, glyph illustration, and name. | Five editable image-and-text frames from **Portfolio tech stack**, starting with TypeScript. The preview and editor share the frames and use Shimmer with autoplay and Loop on. |
| **GitHub README banner** | A compact repository README with the settled Saturn glyph above a sample project introduction. | One static raster frame with the original image and editable tone, color, and grid. Use the existing **Download frame as PNG** action to create the README banner. Copy code remains available for a web embed. |

## Opening an example

1. Each section has one visible button with a distinct accessible name that starts with **Open in playground** and includes the section title. On a clean editor, open the matching starter directly. On an edited editor, use the existing **Replace sequence** dialog before applying the example. Check both frame edits and settings changes since the gallery applies the example's settings too.
2. On confirmation, load the frames and example settings together as one undoable edit, select frame one, and scroll and focus the playground heading. Apply example settings as overrides of the existing editor defaults. The README example uses the current asynchronous Saturn loader. Keep the prior design until the asset loads successfully and keep it available if loading fails.
3. On **Cancel**, preserve the current design, settings, and selected frame, and return focus to the section’s exact gallery button. A successful load focuses the heading without animated scrolling under reduced motion. Respect the existing reduced-motion playback hold.
4. Use the same starter IDs and frame sources as the editor picker. Gallery openings apply the example's playback settings. When a regular starter loads, restore defaults if the settings still match the previous gallery baseline, or preserve deliberate edits. Clear the gallery baseline after that successful load. An already-open, unedited matching example simply scrolls to the playground.

## Approaches and decision

- **Gallery above the editor with in-page buttons.** The landing page and playground already share a page. Place the gallery and editor under one small client boundary so a button can call the existing starter flow, including history, validation, loading, and replacement confirmation. Keep feature copy and preview data separate from editor state.
- **Two alternating sections.** Desktop sections use a 5:7 copy-to-preview grid. Portfolio places its preview on the right, and the README example places its preview on the left. At 880 px and below, copy and the playground action come before the preview. Within a compact Portfolio mockup (560 px or narrower), the glyph and its controls sit above the centered profile. Each section uses generous vertical padding, and the transparent glyphs share the landing demo's dotted backdrop. Portfolio uses the package controller for autoplay, hover holds, glyph stepping, and reduced-motion support. The README banner is a transparent still of the settled glyph display.
- **Keep preset selection in the current page session.** An anchor alone can move focus to the editor but cannot load a design. Preset URL handling would add reload and history behavior and would revisit the previously retired preset links. Use the button flow for this release.

## Constraints and acceptance criteria

- [x] The two sections show recognizable examples. Each preview matches the first settled playground frame and each button works with mouse, touch, and keyboard. The layout fits a 320 px viewport.
- [x] Each section opens the named starter at the first frame with the specified settings. The normal starter picker can load both examples along with its other starters. When the editor has edits, preserve the prior design until its replacement is confirmed.
- [x] Canvas focus, dialog focus, keyboard activation, reduced motion, cancel, and undo/redo work from gallery entry points. If Saturn fails to load, the editor keeps the previous design and reports the failure.
- [x] Code copied from the opened examples reproduces the intended frames and settings. The README starter still exports the same settled Saturn frame as a PNG.
- [x] Keep gallery assets and behavior in `site/`. Quickstart, contribution guidance, launch material, and shareable presets are separate from this work.

## Implementation plan

1. **Define the examples.** Add Portfolio tech stack to the existing starter definitions. Use the same prepared frames in the live preview and playground. Associate gallery copy and playback settings with the starter IDs and verify the transparent Saturn still against the settled glyph output.
2. **Build the gallery sections.** Add the landing section in `site/app/page.tsx` and use the existing section, panel, button, typography, and color styles. Verify the desktop and phone layouts, keyboard order, and accessible names.
3. **Connect the examples.** In `site/components/playground.tsx`, reuse starter selection, pending Saturn decode, history, and the replacement dialog. Add gallery-specific settings application and focus return. Verify each clean opening, confirmation, cancellation, async failure, and undo.
4. **Verify the handoff to export.** Exercise both sections from the built landing page. Compare visible glyphs and playback settings to the expected starter, then check generated code and the selected-frame Saturn PNG.

## Verification and review

Run the production site build and the built playground browser suite in Chromium, Firefox, and WebKit. Cover both entry points with the default design, then repeat with frame-only and settings-only edits. Check the first frame, static versus animated behavior, dialog and heading focus, cancelled replacement, restored history, and the Saturn loading failure. Verify previews on desktop and at 320 px, with keyboard and touch input, and with reduced motion. Compare the download to the existing Saturn output and compile a representative gallery Copy code result in a fresh consumer.

The two-example layout passed `npm run verify` and all 111 built-site tests on Node 24.14.1 across Chromium, Firefox, and WebKit. The browser checks verified preview order, the transparent dotted surfaces, both starter settings, and the live tech stack without a separate pause button.

The compact mockups and equal-width layout passed `npm run site:check`, `npm run site:build`, and the 111-test built-site suite across Chromium, Firefox, and WebKit. After removing an unused class reference, the final build passed all 24 gallery cases across the same browsers. Chromium layout checks at 320, 390, 768, 1024, and 1440 px confirmed that the copy and mockups fit without horizontal overflow.

## Risks and rollback

Preview assets can drift when a starter is edited. Keep the preview-to-starter mapping explicit and verify the first frame in the browser. Gallery launches that apply settings must use the existing confirmation and undo path. The gallery and its entry points can be removed without removing the starter picker or editor.

## Planned refinement

### Current layout

The previous 1440 × 900 capture has two equal desktop columns. Each mockup is about 557 px wide and each row is 666 px tall. Inside those columns, the Portfolio art is limited by a narrow grid track, and the README image is capped at 320 px before its transparent margins. The layout alternates correctly, but both glyphs read as thumbnail-sized illustrations. At 768 px the rows still have two columns, which leaves each preview about 337 px wide. At 320 px the rows stack correctly and the mockup already fills the available width.

### Visual direction

- **Portfolio hero.** Take the reference’s developer-first hierarchy, dark dotted background, and prominent blue glyph treatment. Use the existing fictional developer identity, a slim masthead, a strong name or headline, and one short introduction. Set the live glyph in the larger internal column with enough space for the full TypeScript caption. Let the changing frame colors provide the accent. The four technology frames continue to cycle in the same order and double as the existing keyboard and touch stepping control.
- **GitHub README banner.** Use the repository reference’s document hierarchy. Show a repository name, a quiet README label, then the Saturn Atlas title, a rule, the large banner, and one short project introduction beneath it. Make the banner span most of the document so it feels like a real header image. Use Nanodes typography and surfaces with simple document framing. Use plain text for the preview identity and file labels. The outer **Open in playground** button remains the real route into the starter.
- Both mockups use meaningful content at normal CSS sizes. Keep their framing restrained and visually distinct. Portfolio should feel like a developer landing page and README should feel like a document.

### Layout and responsive behavior

Equal columns remain the desktop rule. Start by widening the gallery alone to about 1,340–1,360 px with responsive gutters and a moderate column gap. Keep the outer copy at a readable measure. A dedicated gallery width makes both mockups larger without shifting the balance between preview and copy or changing the page-wide container.

| Viewport | Proposed layout |
| --- | --- |
| **Wide desktop** | Portfolio preview right, README preview left. Target roughly 630–650 px per preview at 1440 px. Give the Portfolio art a stage around 350–380 px wide and the README image around 520–560 px within its document. Target rows around 760–820 px at 1440 × 900. Use a fluid minimum and generous vertical padding so the rows can grow with their content. These are visual targets for the first review. |
| **Laptop and landscape tablet** | Keep alternating equal columns while both halves are readable. Reduce the column gap and outer padding as width decreases. Let the Portfolio headline and glyph stack inside the mockup if its internal columns get tight. Review the outer breakpoint around 840–900 px based on preview width and actual wrapping. |
| **Portrait tablet** | Stack copy and its playground action above a wide mockup. Cap the mockup around the desktop preview width. A 768 px viewport should give the preview substantially more room than the current two-column layout. Use content-driven height and keep clear padding above and below each example. |
| **Phone** | Keep the same copy-first order and fill the width within the site gutters. Stack the Portfolio introduction above the art, reduce internal chrome and insets, and use the recovered width for the glyphs. Size rows from their content, with a clear transition to the next section. The 320 px layout must fit the longest glyph label, attribution, document title, and controls. |

### Implementation sequence after review

1. Update `site/components/use-case-gallery.tsx` and its CSS module with the two page structures. Keep the existing headings, gallery entry points, preview group labels, and playback component. Adjust `site/lib/playground/gallery.ts` only where supporting copy needs to match the refined example.
2. Give the gallery its own wider grid and fluid row spacing. Tune the mockups at desktop first, then set the outer and inner collapse points independently. Preserve the dotted surfaces, frame grid, colors, and palette. Use display size and available space to enlarge glyphs.
3. Inspect the Saturn still at its intended size and at high device density. If sharpness suffers, render a higher-density still from the same settled starter with the same bounds, layout, and transparency. Keep the original starter and selected-frame PNG export behavior.
4. Update the existing gallery assertions in `site/tests/playground.spec.mjs` for the document hierarchy, larger artwork, equal columns, alternating sides, and stacked layouts. Keep the playback, starter, accessibility, and export assertions.

### Verification before calling the refinement complete

- Capture before and after at **1440 × 900**, **1024 × 800**, **768 × 900**, and **390 × 844**. Check **320 px**, both sides of the final breakpoint, and 200% browser zoom for overflow and readable text. Compare the mockup bounds, visible glyph size, and row height to the current captures. Review a page-context screenshot as well as close-ups. The larger mockups should still read as examples within the landing page.
- Inspect all four settled Portfolio frames for fitting, stable geometry, and legible captions. Check autoplay, hover hold and resumption, keyboard and touch advance, focus visibility, and reduced motion. Confirm the README banner stays sharp and proportional, its image has a useful accessible name, and layout remains stable when it loads.
- Run `npm run site:check`, `npm run site:build`, and the built Playwright suite in Chromium, Firefox, and WebKit. Confirm the two buttons open their matching starters with the expected settings, cancel preserves edits and returns focus, and the README PNG and both examples’ Copy code outputs still work. Compare the Saturn preview with the settled editor frame.
- Keep work within the two gallery sections. If sizing causes clipping or excessive empty space, adjust the gallery tracks, insets, or height targets in its CSS module and repeat the visual review.

### Handoff

The plan was recorded on `develop` at `8ca2650` with the previous gallery work already staged. Only this specification was edited in the planning pass. The previous build and browser results above are the baseline. The next step after visual direction review is the markup and layout pass.

### Refinement implementation and verification results

Implemented on `develop` (Node.js 24.14.1) in `site/components/use-case-gallery.tsx`, its CSS module, `site/public/gallery/readme.webp`, and the gallery assertions in `site/tests/playground.spec.mjs`. `gallery.ts` copy was unchanged. Existing staged changes and the index were left alone.

- **Layout.** The gallery is its own ~1,360 px wide scope. Columns stay equal. Portfolio is on the right, README on the left, and both stack copy first at 880 px and below (881 px is two columns; 880 px is stacked). The Portfolio preview collapses its own columns below a 500 px mockup width.
- **Saturn still.** The new 1280 × 704 WebP is a 2× capture of the settled editor frame, centered on the display with transparency (same 640:352 aspect ratio, same glyph). It matches the editor frame exactly. The old 640 px asset was a slightly smaller rendering.
- **Measurements (before → after).**

| Viewport | Mockup width | Row height | Portfolio glyph | Saturn image |
| --- | --- | --- | --- | --- |
| 1440 × 900 | 557 → 634 | 666 → 792 | 293 → 338 | 320 → 590 |
| 1024 × 800 | 449 → 451 | 592 → 704 | 228 → 393 (stacked inside mockup) | 320 → 407 |
| 768 × 900 | 337 → 680 | 666 → 890 / 1,011 | 287 → 367 | 277 → 636 |
| 390 × 844 | 350 → 358 | 780 → 889 / 854 | 300 → 300 | 290 → 330 |
| 320 × 700 | 280 → 288 | 763 → 865 / 848 | 230 → 230 | 220 → 260 |

  Portfolio's glyph stage is 338 px at 1440, slightly under the 350–380 px target. Readability was good, so I did not widen it. At 1024 px the previews are still only ~451 px wide because the page gutters limit them. No horizontal overflow at 1440, 1024, 881, 880, 768, 390, 320, or 640 px (the 200% zoom equivalent of 1280 px).
- **Portfolio frames.** TypeScript, JavaScript, React, and Node.js all keep the identical glyph box (338 × 250 at 1440; 230 × 169 at 320), with the artwork inside it. Captions are fully visible.
- **Checks run.** `npm run site:check` and `npm run site:build` pass. The built-site Playwright suite (`site/tests/playwright.config.mjs`, with the browser overridden) passes 40/40 in Chromium, Firefox, and WebKit. It covers both handoffs with settings, cancel and focus return, Copy code, Saturn PNG export, playback, keyboard and touch advance, and reduced motion. The new assertions cover the document hierarchy, art size, the Saturn aspect ratio, side alternation at 881 px, and stacking at 880 and 768 px.
- **Limitations.** `npm run verify` was not run, since only `site/` changed. Hover-hold and autoplay were verified by the existing tests, not new visual review. Zoom was emulated with a 640 px viewport, not browser zoom. Skip-link overlap in element screenshots is a capture artifact that also appears in the before captures.
- **Screenshots.** [1440 viewport](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots/final-1440-viewport.png), [1440 Portfolio](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots/final-1440-row1.png), [1440 README](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots/final-1440-row2.png), [1024](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots/final-1024-row1.png), [768](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots/final-768-row1.png), [390](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots/final-390-row1.png), and [320](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots/final-320-row1.png). The before images use the `before-*` prefix.

### Editorial direction pass and verification results

Implemented on `develop` (Node.js 24.14.1) in `site/components/use-case-gallery.tsx`, `site/components/use-case-gallery.module.css`, `site/components/portfolio-stack.tsx`, `site/lib/playground.ts`, `site/lib/playground/gallery.ts`, and `site/tests/playground.spec.mjs`. `src/`, `scripts/`, `site/components/playground.tsx`, and `site/public/gallery/readme.webp` were left untouched, and existing staged changes were preserved.

- **Layout & alignment (supersedes equal-column rule).** Returned `.gallery` to Nanodes’ native `1,200 px` `.container` spine (`x = 120 px` at `1440 px`, flush with the hero and playground) with a `USE CASES` `<MetaLabel>` kicker and asymmetric `5fr / 7fr` alternating desktop columns (stacking copy-first at `880 px` and below; Portfolio collapses internally at `520 cqi` and hides secondary nav links at `420 cqi` / `340 cqi`). On desktop (`> 880 px`), the README copy column right-aligns (`text-align: end`) flush to the outer right rail for symmetry with the left-aligned Portfolio copy, resetting to `text-align: start` when stacked. Row height is content-driven with `--shadow-panel` elevation and token-only spacing.
- **Portfolio Hero ("Editorial Developer Homepage").** Uses Kashif Rezwi’s live portfolio profile (`kashif-rezwi.github.io`, `About / Skills / Projects`, `Kashif Rezwi`, `Full Stack Developer`, `"Building scalable SaaS products end-to-end, from database to dashboard."`, `— Projects / — Contact`). Replaced the approximated tech shapes in `site/lib/playground.ts` with the official TypeScript (`#3178C6`), JavaScript (`#F7DF1E`), React (`#61DAFB`), Node.js (`#5FA04E`), and MongoDB (`#47A248`) SVG paths from `kashif-rezwi.github.io`, and reduced the rendered glyph width by ~8% via `6%` horizontal padding on `.nanodes-image`. Moved `.glyph-dot-surface` onto the full transparent portfolio canvas with a right-biased mask, unclipped the ambient glow (`contain: layout`), wrapped `PortfolioStack` with `.glyph-renderer` so focus renders corner brackets cleanly outside the `N` badge (`outline-style: none`), and added a passive `aria-hidden` 5-segment hairline indicator + `01 / 05` counter synced via `MutationObserver`.
- **GitHub README Banner ("Authentic Single-Sheet Repository Document").** Removed the nested double-box chrome in favor of a single unified sheet: `var(--color-surface-1)` repository strip (`orbit-labs / saturn-atlas` + `Public` pill) and tab bar (`README.md` active underline + `MIT license`), and a `var(--color-sunken)` document body with flush-inset H1 + rule, framed recessed `.bannerFrame` preserving transparent `.glyph-dot-surface` + `readme.webp` (`loading="eager" fetchPriority="low"`), description, muted metadata tags (`v1.4.0`, `MIT`, `docs`), and a bottom-faded `Quick start` teaser.
- **Measurements (pass 1 → final).**

| Viewport | Copy / Mockup width | Row height (Portfolio / README) | Portfolio glyph | Saturn image | Overflow |
| --- | --- | --- | --- | --- | --- |
| 1440 × 900 | 634/634 → 473 / 663 | 792/792 → 548 / 830 | 338 → 323 × 251 (`pre` 314 px, -8%) | 590 → 599 × 330 | 0 |
| 1024 × 800 | 451/451 → 379 / 530 | 704/704 → 472 / 714 | 393 (stacked) → 251 × 190 (side-by-side) | 407 → 479 × 263 | 0 |
| 881 × 800 | 388/388 → 322 / 451 | 704/704 → 646 / 675 | 330 → 367 × 289 (stacked inside) | 360 → 407 × 224 | 0 |
| 880 × 800 | 680 → 660 / 660 | 892/1013 → 762 / 1,015 | 367 → 322 × 250 | 636 → 597 × 328 | 0 |
| 768 × 900 | 680 → 660 / 660 | 890/1011 → 762 / 1,015 | 367 → 322 × 250 | 636 → 597 × 328 | 0 |
| 640 × 450 (2×) | 595 → 592 / 592 | 837/960 → 730 / 978 | 315 → 285 × 219 | 551 → 535 × 294 | 0 |
| 390 × 844 | 358 → 350 / 350 | 889/854 → 847 / 901 | 300 → 278 × 213 | 330 → 314 × 173 | 0 |
| 320 × 920 | 288 → 280 / 280 | 865/848 → 823 / 894 | 230 → 217 × 161 (`pre` 210 px) | 260 → 244 × 134 | 0 |

  CSS `zoom: 2` at `1280 × 800` also reported `0` overflow. All five Portfolio frames (`TypeScript`, `JavaScript`, `React`, `Node.js`, `MongoDB`) kept identical box geometry (`663 × 371` mockup, `323 × 251` glyph, `314 px` art at `1440 px`; `280 × 402` mockup, `217 × 161` glyph, `210 px` art at `320 px`) with synced `01 / 05`–`05 / 05` readouts and zero clipping.
- **Checks run.** `npm run site:check` and `npm run site:build` passed on Node 24.14.1. The built-site Playwright suite (`site/tests/playwright.config.mjs`) passed **41/41** before adding MongoDB and **12/12** gallery tests after adding MongoDB across Chromium, Firefox, and WebKit — covering aligned `1200 px` rail, `5fr / 7fr` split, right-aligned README copy on desktop and left-aligned stacked layout, `1024 / 881 / 880 / 768 / 320` layouts, autoplay, hover-hold and resume, `01 / 05`–`05 / 05` sync, `.glyph-renderer` focus markers, eager `readme.webp` load, both playground handoffs with settings (and exact gallery-to-editor ASCII parity for the official icons), cancel/Escape focus return, undo/redo, Copy code, Saturn PNG download, touch retry on 404, and reduced motion.
- **Limitations.** `npm run verify` was not run because only `site/` and `docs/` changed. `scripts/serve.mjs` still omits `.webp` from its MIME map (browsers render `readme.webp` correctly locally).
- **Screenshots.** [Full page 1440](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/full-1440.png), [1440 Portfolio](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/v2-1440-row1.png), [1440 README](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/v2-1440-row2.png), [1440 focus](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/focus-1440.png), [1440 React](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/frame-1440-3.png), [1440 Node.js](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/frame-1440-4.png), [1440 MongoDB](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/frame-1440-5-mongodb.png), [768 README](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/v2-768-row2.png), [320 Portfolio](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/v2-320-row1.png), and [320 MongoDB](/Users/kashifrezwi/.gemini/antigravity/brain/323e5d85-80e1-4bd0-86c3-4d6f99e06565/scratch/shots-v3/frame-320-5-mongodb.png).

### Final review follow-up

After the responsive refinement, the Portfolio glyph and controls precede the centered profile in narrow mockups. The profile preview reserves its glyph's dimensions before hydration, and the landing hero reserves its grid, controls, and reduced-motion note. The README layout keeps its original title-first document order. The local test server now serves the WebP preview as `image/webp`.

The gallery baseline is cleared on successful ordinary starter changes, so deliberately edited settings remain in effect across subsequent starter changes. Gallery loading, cancellation, return focus, history, and both export paths passed the 141-test built-site suite in Chromium, Firefox, and WebKit on Node 24.14.1. The mobile cold-render test verifies stable Portfolio height and playground top position in all three browsers. Chromium checks at 320, 390, 610, 768, 1,024, and 1,440 px with both motion preferences showed no movement of the hero, gallery, or playground starting position after hydration. The reduced-motion notice adds 14 px to the editor height at 320 and 390 px when its second line appears.

The final hero cleanup shares the minimum image height between the reserved host and its mounted display. The reduced-motion instruction reserves its space but stays hidden until the controls are ready. On Node 24.14.1, `npm run site:check` and `npm run site:build` passed. The full built-site run passed 140 of 141 tests across Chromium, Firefox, and WebKit. The previously intermittent WebKit transition-dropdown test timed out and then passed three isolated reruns. The updated cold-render and reduced-motion browser tests passed in all three engines. Eight Chromium touch-emulation cases at phone and tablet sizes (including a short viewport) kept the hero, Portfolio height, and playground top stable with both motion preferences. The instruction also stayed hidden with JavaScript disabled.
