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

Sequence controls should allow the user to compare settings while the preview is playing. Active inspector interactions hold automatic selection until the interaction or input completes so an edit applies to the intended frame. Text sessions and open menus or pickers may extend across multiple playback intervals. Explicit transport actions and structural sequence edits still select a stable frame for inspection.

- Preserve requested playback through inspector changes and remounts, including section resets. Autoplay off stops playback, explicitly enabling it starts or queues playback, and manual Pause survives other edits. Loop off still finishes on the final settled frame.
- The same interaction policy applies to frame and sequence controls, including advanced fields and the raster picker. A completed interaction releases the hold with a fresh interval. Immediate controls can remain focused while playback progresses; text editors and open pickers retain their frame until completion.
- Suspend automatic advances while raster input or the current preparation revision is pending or invalid. Resume after validation and other temporary holds clear if playback was requested. Keep Copy code and PNG gated on the accepted current design.
- Keep the existing display controller, history and transport boundaries. The website owns the preview playback policy; no package API changes are required.

The inspector marks frame-scoped controls using the existing registry. The editor preserves the playback request across accepted revisions. Native interaction tracking updates the playback guard synchronously and defers feedback until after input events. Explicit frame selection, frame-list edits and history navigation retain their inspection behavior.

### Verification

- Node 24.14.1 passed `npm run site:check` and `npm run verify` (six Node tests, 11 library browser tests, package dry run, production site build).
- The final built playground suite passed all 153 tests across Chromium, Firefox and WebKit. The playback tests cover settings while focused, remounts, manual Pause, autoplay, one-shot completion, invalid drafts, deferred raster decoding, PNG gating and Copy code.
- Additional browser probes covered all 27 registry controls across the three engines. Chromium checks at 320, 768 and 1280 px covered live edits, all four section resets, frame-selection holds and resume, including touch input at the two narrow widths.
- Actual JavaScript, React, Astro, Vue and Svelte clipboard exports compiled and played in a temporary consumer of the local package for editable text/SVG and mixed raster sequences. Each matched the preview's settled frames, timing, activation, hover resume, looping and cleanup.
- The initial WebKit native-input regression was resolved by keeping frame-focus holds in the timer scheduler without React state updates during clicks. Reloading the editor under the paused test clock made Firefox's transition-paint check deterministic. The affected tests passed in the final suite.

### Playback review fixes

The focus-based interaction policy in this review was superseded by the completion-based policy recorded below.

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

### Resume after completed inspector edits

The following record describes the initial completion-based policy. The multi-step interaction follow-up below supersedes its typing and color-picker behavior.

- Hold the selected frame during a pointer press or drag, keyboard press, text input, an open frame dropdown, and unfinished numeric, hex or file-picker input. Idle control focus does not suspend playback.
- Commit valid typed numeric and shorthand hex values after 500 ms of inactivity. Enter and blur still commit immediately, and Escape discards the draft. An unfinished invalid value can be corrected or discarded without changing the accepted design.
- After an interaction completes, restart the playback interval on the current frame. Frame edits also restart the interval once preparation permits playback. Keep keyboard focus on the corresponding control when playback advances, or return it to the section heading if the control is absent.
- Preserve manual Pause, glyph hover, queued replay, validation, raster decoding, visibility and reduced-motion holds. Copy code and PNG export continue to use the validated design.

Verification on Node 24.14.1:

- `npm run site:check` and `npm run verify` passed. The latter includes six Node tests, 11 library browser tests, package dry run and production build.
- All 177 built-site browser tests passed across Chromium, Firefox and WebKit over the full run and focused reruns. The full run passed 175 tests, and two WebKit clock-sensitive regressions were changed to use real browser timing and passed in all three engines with the same production build.
- Real-time scale edits and drags resumed automatically in Chromium, Firefox and WebKit at desktop width, with additional Chromium touch checks at 320 and 768 px. Frame-specific control probes covered mode, presets, paths, scale, text settings, alignment, color, advanced frame controls and raster tone. The native color input value also applied and resumed in each engine. File chooser cancellation was simulated, and actual physical-device and operating-system picker UI were not exercised.
- Actual JavaScript, React, Astro, Vue and Svelte clipboard exports for editable and mixed raster sequences compiled and played, including exact preview frames, autoplay, click/hover resume, wrapping and cleanup.

### Multi-step inspector interactions

- Swatches, radios, toggles, reset actions, range sliders and numeric step increments use the immediate-interaction policy. Playback resumes on completion even when their controls retain focus.
- A focused textbox or textarea, and a numeric text-entry session started by clicking, tabbing into or typing in the readout, retain the selected frame until completion. Numeric arrow steps release that session after applying the step. Single-line fields finish on Enter or blur. Textareas accept Ctrl/Cmd+Enter or blur, keeping ordinary Enter for line breaks. Escape leaves the text session; already applied live edits remain. Numeric and shorthand hex drafts commit on Enter or blur and can be discarded with Escape.
- Dropdowns, the color picker and the file chooser hold the frame until they close. The color picker uses the website's existing Mantine popover and picker to expose an explicit open state, with live color updates and dismissal via Done, Escape or outside click.
- Release the completed interaction with a fresh frame interval, preserving manual Pause, glyph hover, invalid preparation, pending raster decoding, visibility, reduced-motion and queued replay holds.

Verification on Node 24.14.1:

- `npm run verify` passed for the final build, including six Node tests, 11 library browser tests, package dry run and production website build.
- All 180 built-site browser tests passed across Chromium, Firefox and WebKit. After refining deliberate numeric and single-line text entry, the final build passed all 24 affected inspector, picker and playback regression tests across those same engines.
- Browser probes confirmed that tabbing into a numeric readout holds the current frame and that arrow increments release it without blur. The color popover remained open across playback intervals and resumed after Done at 320, 768 and 1280 px, using emulated touch at the two narrower widths. Its layout was visually reviewed at phone and desktop sizes.
- Copy code preserved custom color edits and sequence settings. All five actual clipboard formats compiled and played for editable and mixed raster sequences. PNG download and raster input remained covered by the built-site suite.

### Controller interaction audit

All 27 registry controls are classified below. Composite controls declare the interaction on each interactive part. The playground listens only to its marked controls, including the inspector footer and toolbar menus.

| Controls | Interaction | Completion |
| --- | --- | --- |
| Mode, Image source, Image tone, Text alignment, Grid height, Display style | Immediate segmented choice | Pointer or activation-key release |
| Autoplay, Loop, Click glyph to advance, Branding badge, Wrap text | Immediate toggle | Activation completes; Autoplay off explicitly stops the sequence |
| SVG scale, Grid width, Fixed height, Letter spacing, Line gap, Node gap, Animation duration, Frame interval, Glyph size, Glow radius | Range drag or immediate step; multi-step numeric readout | Range/arrow release, or Enter, Escape or blur for typed values |
| SVG preset, Transition | Multi-step dropdown | Option selection or dismissal |
| Text/Caption, SVG path, Accessible label | Multi-step text entry | Enter for single-line text, Ctrl/Cmd+Enter for multiline text, Escape or blur |
| Frame color | Immediate swatch; multi-step color popover and hex field | Swatch release, popover dismissal, or Enter, Escape or blur for hex |

Other playground actions follow the same policy:

- Raster file chooser, Code format, Add frame, Starter examples, and Replace sequence confirmation retain the current frame while the selection or confirmation is open. Cancellation releases the hold; confirmed structural changes follow the existing selection and playback rules.
- Section disclosures, individual value resets, section resets, Copy code, and PNG download complete on activation. Export actions capture the validated design when activated.
- Frame selection, removal, previous/next, Undo and Redo retain explicit inspection behavior. The Play/Pause transport and glyph activation use their own playback rules.
- Passive editor content, disabled controls and scrolling do not hold the playback clock. Pointer or keyboard interaction starts a hold only at an enabled, marked control or its associated label. Text focus and open or pending interactions are tracked separately from completed presses. Keyboard holds track activation keys, with Tab, shortcut modifier releases and window blur recovering incomplete holds.
- Each interaction invalidates the previous scheduled advance synchronously. A quick press and release or click-only activation near the interval boundary still gets a fresh interval, even if its playback feedback has yet to repaint.
- Automatic frame changes restore focus to the current frame's active radio or swatch, or to the corresponding control or section heading when appropriate.

Verification on Node 24.14.1:

- `npm run verify` passed (six Node tests, 11 library browser tests, package dry run and production site build).
- All 192 then-current built-site cases passed across Chromium, Firefox and WebKit over the full run and focused reruns on the same production build. The full run passed 184 of its original 189 cases. Three missed simulated-clock cases were corrected to complete the control release paint before advancing the timer. A Firefox content-process crash in the combined classification test prompted splitting and reordering that audit by input mode. WebKit had not run the superseded test. The final focused run passed all 24 cases, including both classification tests, the interval-boundary regression, transition changes, manual Pause, queued replay, raster replacement and toolbar menus.
- Field-by-field browser probes covered all ten range/readout pairs, frame mode and image source/tone, SVG preset/path, text fields, alignment, wrapping, color, grid, and sequence settings. Real-time Copy code and Autoplay re-enable resumed without blur in all three engines. Chromium pointer and emulated touch probes at 320, 768 and 1280 px covered range changes, the color picker and Code format. Physical mobile devices and operating-system file dialogs were not exercised.
- PNG download and raster import passed the built-site suite. Actual clipboard exports for editable and mixed raster sequences compiled and played in JavaScript, React, Astro, Vue and Svelte, reproducing the preview frames, autoplay, click/hover resume, wrapping and cleanup.

### Final keyboard and activation follow-up

The final review narrowed key tracking to activation keys, restored focus to the current frame's active swatch, moved field markers onto actionable elements, excluded disabled controls, and shared the existing interval invalidation path with click-only activation.

Verification on Node 24.14.1:

- `npm run verify` passed, including six Node tests, 11 library browser tests, package dry run and production website build.
- All 204 built-site cases passed across Chromium, Firefox and WebKit in two complementary runs on the same production build. The 45 focused cases included the four new regression tests in every engine. The remaining 159 cases covered the rest of the editor and landing page suite. Both runs passed without retries.
- The original review probes passed in all three engines, including missing shortcut keyup, active swatch focus and arrow navigation, passive help text, disabled Undo, and click-only Copy code near the old deadline. Real-time Copy and Autoplay re-enable resumed without blur. All ten numeric range/readout pairs passed their keyboard and entry checks in each engine, and Chromium touch/pointer checks passed at 320, 768 and 1280 px.
- Actual clipboard files for editable and mixed raster sequences compiled and played in JavaScript, React, Astro, Vue and Svelte with matching preview frames, autoplay, hover and click resume, wrapping and teardown. Raster input and PNG download also passed the built-site suite. Missing native key releases and click-only activation were simulated, and physical assistive technology, operating-system dialogs and mobile hardware were not exercised.
