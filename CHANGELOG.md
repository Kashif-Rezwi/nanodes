# Changelog

## Unreleased

### Library

- Add `scatter`, `dither` and `cluster` cell-dissolve transitions with an integrated scramble effect.
- Add explicit `loop` control, enabled by default alongside autoplay. Non-looping sequences stop at the final frame and can replay from the beginning.
- Preserve playback when the glyph is activated. Pointer hover holds autoplay and leaving resumes it without requiring the glyph to lose focus.

### Website and playground

- Keep playback running through sequence setting changes and hold the selected frame during frame-specific edits. Preserve manual Pause and resume after valid preparation.
- Build, reorder, edit, undo and redo sequences of up to 24 frames, with shared animation, appearance and grid settings.
- Copy the complete validated design as JavaScript, React, Astro, Vue or Svelte, and download the selected settled frame as a PNG.
- Sample local PNG and JPEG images into the glyph grid and export their prepared artwork without the original image file.
- Add portfolio tech-stack and Saturn README-banner examples that open as editable playground starters.

### Documentation

- Update the README and framework guide with a compatible quickstart, API defaults, playback behavior, image workflows and a Nanodes-rendered banner.

## 0.1.3 — 2026-12-11

- Keep the built-in Explore badge inset from the display edges while allowing it to fit compact image and text displays.
- Refine the expanded badge so its label and new-tab arrow stay aligned on hover and keyboard focus.

## 0.1.2 — 2026-12-04

- Mounted image and text displays now include the Nanodes attribution badge by default. Pass `branding: false` to `mountDisplay()` to hide it for an individual display.
- Interactive glyph displays show a visible keyboard focus indicator.

## 0.1.1 — 2026-11-21

- Link the package homepage and playground to the public Vercel website.
- Unify the glyph wordmark, description and documentation links across the website, GitHub and npm.
- No changes to library runtime, CSS, types or public API.

## 0.1.0 — 2026-11-21

Initial release extracted from the portfolio glyph treatment:

- Text and filled SVG path preparation, including stacked text/SVG scenes.
- Shared DOM display with diagonal shimmer or instant transitions.
- Configurable playback, keyboard advance, offscreen suspension and reduced motion.
- Explicit cleanup, scoped CSS and TypeScript declarations.
- Zero runtime dependencies; ES module exports for JavaScript and CSS.
