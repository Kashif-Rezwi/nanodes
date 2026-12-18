# Playback defaults and code formats

## Goal

Start usable multi-frame glyphs playing in a loop by default. A glyph activation advances one frame and preserves the current playback intent. Make the destination framework clear before copying an editor design.

## Acceptance criteria

- The package, landing demo, and first editor sequence start in a loop with motion enabled. The package exposes `loop: false` for one-shot playback, and the editor preserves its Loop and Autoplay controls.
- Pointer hover holds the next automatic advance. Clicking the glyph advances once and leaving it resumes after a fresh interval. Explicit pause, reduced motion, hidden documents, and offscreen displays retain their existing safeguards. Keyboard and touch still advance a frame.
- The inspector offers JavaScript, React, Astro, Vue, and Svelte. Each clipboard format preserves the complete validated design and cleans up its display. The default is JavaScript.

## Implementation

1. Extend the shared package clock with an opt-out loop flag and reuse it in generated code. Animated hosts use the same pointer behavior. The hero and editor keep their own selection clocks so their transport and inspector can reflect the current frame.
2. Wrap one generated mount function with the supported integration lifecycles. Keep browser-only SVG preparation inside mount. The editor format choice stays separate from the design and its undo history. No framework dependencies are added to the package or site.
3. Run package verification, the built playground suite across installed browsers, and fresh consumers for the generated formats.

## Release dependency

The generated integration uses the playback behavior and `loop` option in this build. A compatible package release is required before publishing the new export controls on the public site.

## Verification

- Node 24.14.1 passed `npm run verify` with six Node tests, 11 package browser tests, the package dry run, and the production site build. The package tests exercise default looping, pointer-leave resume after clicking, and the last-frame boundary and replay with Loop off.
- All 66 built playground tests passed in Chromium, Firefox, and WebKit. Added coverage checks default looping and click-to-advance for both the landing demo and editor, and verifies the selected clipboard format. Existing reduced-motion, keyboard, visibility, PNG and invalid-draft checks passed.
- Copied all five formats from the built editor into a temporary project installed from a local Nanodes tarball. JavaScript bundled with esbuild, React ran under Strict Mode, Astro passed a production build, and Vue and Svelte used their component compilers. Chromium confirmed that every mounted design matched the preview's settled frames and passed autoplay, hover hold, click-to-advance, pointer-leave resume, loop and teardown. A second JavaScript export with Loop off held on the final frame through continued clock time and glyph activation.

## Focus, replay, and copy feedback follow-up

- Inspector settings focus holds the autoplay clock without changing render state during native form interaction. Leaving the settings starts a fresh interval. Glyph activation and pointer hover use their existing rules.
- Arriving at the final frame of a one-shot sequence clears the play request. `show()` can inspect other frames after completion. Calling `play()` at the boundary queues replay until the playback holds clear.
- A completed clipboard write confirms its own format and only shows the checkmark while that format is selected. The hero uses the package's reduced-motion handling for its transitions.

Node 24.14.1 passed `npm run verify` and the final `npm test` rerun. The two focused package playback tests passed in Chromium, Firefox, and WebKit, including replay with simulated media-query changes. All 75 built playground tests passed across those engines. All five real clipboard formats compiled and played in a fresh consumer of the local tarball. The JavaScript export with Loop off stayed on its final frame after autoplay and glyph activation.

## Final-frame completion and copy confirmation

- The editor finishes a one-shot sequence after the final transition and dwell interval, even if the pointer stays over the glyph. Hover still holds automatic advances between frames.
- Copy feedback uses the design and format captured when the write begins. The checkmark appears for matching drafts, settings, and format. Selecting a different preview frame leaves that sequence confirmation visible.

The two Astro export forms register different custom element names so a page can contain both editable scenes and prepared raster sequences without sharing an incompatible registration. Each retains its own mount and disconnect lifecycle. Clipboard feedback ignores superseded requests, and the landing-page copy buttons only confirm the current source value.

Node 24.14.1 passed `npm run verify`. The built playground suite passed all 78 tests across Chromium, Firefox, and WebKit. The regression tests hold the pointer over the last glyph with a transition longer than the dwell and defer clipboard completion across design and format changes. They also cover copying the updated design, changing only the selected frame, and changing a sequence setting.

### Final review follow-up

On Node 24.14.1, `npm run verify` passed (six Node tests, 11 library browser tests, package dry run, and production site build). All 141 built-site browser tests passed across Chromium, Firefox, and WebKit. New coverage checks landing copy confirmation when the displayed code changes, out-of-order clipboard success and failure, and Astro scene/raster registration in both orders. Actual clipboard examples compiled and ran in JavaScript, React, Astro, Vue, and Svelte for editable scenes and mixed raster sequences. A real Astro build containing both component types rendered and cleaned up both instances in either page order.
