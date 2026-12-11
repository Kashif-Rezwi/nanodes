# Changelog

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
