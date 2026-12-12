# Download PNG

## Goal and scope

Download a styled image of the selected frame from the top-right corner of the canvas. Keep the full-sequence Copy code action in its own footer at the bottom of the right-hand inspector, after the four section disclosures. Image input, uploads, preset sharing, README generation, gallery work and library changes are out of scope.

## Acceptance criteria

- Mirror the bottom-right branding mark at the top right of the canvas. Keep the button available without branding. Leave the dock for transport and the counter. Its accessible name and hover and focus tooltip identify the current frame. Provide a 44 px touch target and keep the dock inside the stage at 320 px.
- Use the selected settled target even during a transition. Preserve the common grid, color, variant, glyph size, glow and optional mark. Exclude controls. Number the file by its position, for example `nanodes-frame-02.png`. Downloading must not advance the glyph.
- Disable both exports for pending or invalid sequences. Support keyboard navigation and reduced motion.

## Decision and constraints

Draw prepared rows to a bounded high-resolution browser canvas. This avoids capturing intermediate animation and keeps resolution independent of viewport size. Use the dark stage background and system font, without the editor dot grid. The bitmap scales to at most 2048 pixels on either axis.

## Plan

1. Implement the renderer in site/lib/playground/banner.ts. Pass the current selection, appearance and numbered filename from the canvas action.
2. Verify downloaded pixels, keyboard and touch behavior, accessible feedback and narrow layouts. Run the built editor suite, consumer checks, site:check and verify. Review scope, docs and dependency diff.

## Risks and rollback

Rasterization and blur can differ across systems. Handle failed downloads. Remove the canvas action and renderer independently of the code generator to revert.

## Initial image verification before layout review

- Compared centered bright pixels with 2× Chromium screenshots and reviewed the images visually. The database with caption, custom triangle and wrapped text at two sizes had 82–93% direct bright-pixel overlap. The canvas approximates ambient glow and can differ at anti-aliased glyph edges.
- Checked custom colors, spacing, alignment, scale, fixed and Auto grids, 11 and 16 px glyphs, zero and 20 px glow, both variants and branding on/off. Downloads during and after a 1200 ms shimmer were byte-identical.

## Initial two-action layout verification (superseded)

- Node 24.14.1 passed `npm run site:check` and `npm run verify` (2 Node tests, 7 Chromium library tests, 26-file package dry run and production website build).
- `npx playwright test --config site/tests/playwright.config.mjs --browser=all` passed 54/54 on the built website, 18 each in Chromium, Firefox and WebKit. Checks included keyboard activation, hover and focus tooltips, reduced motion, export gating, frame-specific filenames, selected colors, PNG dimensions and unchanged selection.
- Reviewed the existing local development site at 1440, 1024, 768, 390 and 320 px. Chromium touch emulation at 768, 390 and 320 px confirmed a 44 × 44 px target, no horizontal overflow and a frame-two download without advancing. Physical touch devices were not tested.
- Repeated the PNG comparisons from the canvas button for all three modes. The image results matched the initial range above. The 1200 ms transition check again produced identical target and settled files.
- Reviewed the combined changes against HEAD, local documentation links and package boundaries. The website was local only.

## Final layout verification

- Node 24.14.1 passed `npm run verify` after the final code and test changes: 2 Node tests, 7 Chromium package browser tests, a 26-file package dry run, and the production Next.js build with TypeScript checking.
- `npx playwright test --config site/tests/playwright.config.mjs --browser=all` passed 57/57 built-editor tests: 19 each in Chromium, Firefox and WebKit. The footer regression checks that Copy code follows Frame, Animation, Appearance and Advanced, sits at the inspector bottom on desktop, and remains full width without overflow on mobile. The editor suite also covered keyboard copy, singular and plural counts, pending and invalid draft gating, PNG download and selection-specific feedback.
- Reviewed the live local preview at [http://127.0.0.1:3000/#playground](http://127.0.0.1:3000/#playground), which returned HTTP 200. With frame 2 selected, Chromium review covered the 1440 × 960 desktop layout and a 390 × 844 phone viewport. The phone capture includes the complete 350 × 1240 playground; the PNG tooltip reads “Download frame 2 as PNG”.
- Local review captures are outside the repository: `/private/tmp/nanodes-consumer.uZJ5FNd6/final-inspector-desktop.png`, `/private/tmp/nanodes-consumer.uZJ5FNd6/final-inspector-phone.png`, and `/private/tmp/nanodes-consumer.uZJ5FNd6/final-inspector-tooltip.png`.
- Physical-device touch and screen-reader review were not performed.
