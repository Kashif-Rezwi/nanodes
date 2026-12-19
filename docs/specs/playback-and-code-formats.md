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

- At the time of this review, inspector settings focus held the autoplay clock during native form interaction. The live inspector policy below narrows the hold to frame-specific controls.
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

## Live inspector playback policy

Sequence controls should allow the user to compare settings while the preview is playing. A frame-specific control holds automatic selection while it has focus so it cannot edit the wrong frame. Explicit transport actions and structural sequence edits still select a stable frame for inspection.

- Preserve requested playback through inspector changes and remounts, including section resets. Autoplay off stops playback, explicitly enabling it starts or queues playback, and manual Pause survives other edits. Loop off still finishes on the final settled frame.
- Derive frame-edit holds from the control registry's existing frame scope, including advanced frame controls and the raster picker. Focus leaving a frame control releases the hold with a fresh interval. Sequence controls can remain focused while playback progresses.
- Suspend automatic advances while raster input or the current preparation revision is pending or invalid. Resume after validation and other temporary holds clear if playback was requested. Keep Copy code and PNG gated on the accepted current design.
- Keep the existing display controller, history and transport boundaries. The website owns the preview playback policy; no package API changes are required.

The inspector marks frame-scoped controls using the existing registry. The editor preserves the playback request across accepted revisions and uses timer-only focus handling to keep native form interactions reliable in WebKit. Explicit frame selection, frame-list edits and history navigation retain their inspection behavior.

### Verification

- Node 24.14.1 passed `npm run site:check` and `npm run verify` (six Node tests, 11 library browser tests, package dry run, production site build).
- The final built playground suite passed all 153 tests across Chromium, Firefox and WebKit. The playback tests cover settings while focused, remounts, manual Pause, autoplay, one-shot completion, invalid drafts, deferred raster decoding, PNG gating and Copy code.
- Additional browser probes covered all 27 registry controls across the three engines. Chromium checks at 320, 768 and 1280 px covered live edits, all four section resets, frame-selection holds and resume, including touch input at the two narrow widths.
- Actual JavaScript, React, Astro, Vue and Svelte clipboard exports compiled and played in a temporary consumer of the local package for editable text/SVG and mixed raster sequences. Each matched the preview's settled frames, timing, activation, hover resume, looping and cleanup.
- The initial WebKit native-input regression was resolved by keeping frame-focus holds in the timer scheduler without React state updates during clicks. Reloading the editor under the paused test clock made Firefox's transition-paint check deterministic. The affected tests passed in the final suite.

### Playback review fixes

- Reconcile hover with the replacement glyph using the last non-touch pointer position and the stable host's leave event. A keyboard-driven remount retains a real hover hold and moving away releases it.
- Frame and Advanced reset buttons inherit their frame-edit hold from the registry controls they reset. Activation restores section-heading focus and resumes requested playback with a fresh interval.
- Preserve an explicit replay request while the last frame is invalid, pending or held. Start at the first frame once the current design and holds permit it. Manual Pause, Autoplay off and structural inspection cancel the queued request.
- Sequence-only edits preserve pending user raster imports. The editor history reducer applies settings and completed raster data to the latest selected design, guarding the original frame identity. Frame edits, selection and structural changes still invalidate obsolete decodes.
- Report effective playback holds separately from the transport request. Focus holds update the scheduler immediately and defer status rendering to a paint, preserving native WebKit controls. The selected frame tab describes the held playback state.

Verification on Node 24.14.1:

- `npm run site:check` and `npm run verify` passed (six Node tests, 11 library browser tests, package dry run and production website build).
- All 168 built-site tests passed across Chromium, Firefox and WebKit, including the five review regressions, queued replay cancelled by manual Pause, native inputs, reset focus, raster history, invalid/pending export gating, PNG downloads and Copy code.
- A temporary reducer probe verified both orders of raster completion and settings edits, current selection preservation, and rejection of obsolete frame results. Browser probes exercised the frame controls in all three engines and all four section resets at 320, 768 and 1280 px, including touch at narrow widths.
- Actual clipboard examples from the final build compiled and played in JavaScript, React, Astro, Vue and Svelte for editable scenes and mixed raster sequences. Each reproduced the preview frames, timing, activation, hover resume, looping and teardown.

### Valid final-frame replay follow-up

Immediate replay and the automatic scheduler share the same playback readiness check. Re-enabling Autoplay or activating Replay at a valid final frame uses the existing queued replay state while the preview is held. Leaving the hold starts at the first frame, and manual Pause can cancel the request. Copy code remains available for the validated design while playback waits.

Verification on Node 24.14.1:

- `npm run verify` passed (six Node tests, 11 library browser tests, package dry run and production site build).
- All 171 built-site browser tests passed across the three engines over the full run and targeted retries. Five tests timed out during an unusually long run and all passed on immediate retry with the same build. The new regression covers keyboard Autoplay and Replay while hovered, release, manual Pause and Copy code for the full sequence.
- Real-timing browser probes confirmed the valid final-frame replay also waits for offscreen and simulated document-visibility holds in Chromium, Firefox and WebKit.
- Actual clipboard exports for editable and mixed raster sequences compiled and played in JavaScript, React, Astro, Vue and Svelte, with matching frames, autoplay, hover resume, wrapping and cleanup.
