# Playground sequence editor

**Status** — Historical delivery record. The [playground controller](playground-controller.md) defines the current 1–24 frame bounds, synchronized playback selection, and reduced-motion behavior.

## Goal

Give visitors a complete glyph sequence to explore on their first visit. Let them build on the example by changing its content, adding frames, and arranging the order they want to preview.

This follows the [two-frame editor](live-two-frame-editor.md) and provides an ordered design for the future sharing and export features in the [v2 plan](v2-phase.md).

## Acceptance criteria

- [x] **Start with an editable sequence.** Text starts with Portfolio headline (`DESIGNER` → `DEVELOPER` → `MAKER`). Image starts with From code to cloud (code brackets → database → cloud). Image + text starts with Project switcher (Spark and `STUDIO` → Orbit and `ATLAS` → Blocks and `TOOLKIT`) and is selected on first load. Ask before replacing edits with a starter.
- [x] **Build and select frames.** The frame strip shows order and the selected frame. The `+` menu appends a Text, Image, or Image + text frame, selects it, and takes focus to the editor. Visitors can keep adding frames and mix types. The preview arrows select an adjacent frame and update its preview and fields.
- [x] **Remove and recover.** Each frame has a dedicated `×` action. Removing a selected frame selects the next available frame, or the previous one at the end. Removing any other frame preserves the selection. Keyboard undo restores the removed draft and its place in the sequence, and redo reapplies the deletion. An empty sequence offers a way to add a frame.
- [x] **See edits and fix errors.** The selected frame updates as the visitor edits it. Validation identifies the frame and field to fix. Valid frames stay editable and previewable, and full playback resumes when all drafts are valid.
- [x] **Preview in order.** A single set of controls supports previous and next frame, play, pause, replay, and optional loop. Play starts at the first frame, gives each frame time to be seen, and stops after the last frame unless Loop is enabled. The displayed frame and the edit selection remain distinct during playback. The initial implementation returned the preview to inspection when editing or selecting a frame. The [live inspector playback policy](playback-and-code-formats.md#live-inspector-playback-policy) now controls editing behavior.
- [x] **Use the editor on narrow screens and with assistive input.** Frame and playback controls work with touch and keyboard, including visible focus and sensible focus placement after removal. Reduced motion uses static swaps with a visible dwell. The preview keeps its bounds across frame types and content changes. The landing hero still advances on visitor input.

## Approach

Use one ordered sequence with stable frame IDs and a shared inspector. Three independent starters teach the supported inputs by example. A single editable list also supports mixed sequences, and keeps the interaction consistent from one frame to a longer sequence. The preview arrows select an adjacent frame and update the inspector. With Loop enabled, the arrows wrap between the first and last frames. With Loop off, each direction is unavailable at its boundary.

The Playground heading sits above the editor. Choose examples from the dropdown beside the frame strip. The frame strip ends with `+` and scrolls to reveal the newest frame when it overflows. Inserting a frame moves `+` with a short animation that respects reduced motion. The preview keeps Previous, Play/Pause, and Next together. The inspector groups frame content, Transition, and Loop. A small SVG play indicator replaces the frame number during playback and clears on pause or completion. The panels stack on narrow screens.

Tabs show a single line with the content-type icon after the title. Their selected fill matches the glyph-type selector. Deletion adds no message or Undo button to the toolbar. While focus is inside the editor, ⌘/Ctrl + Z undoes frame changes, ⌘/Ctrl + Shift + Z redoes, and Ctrl + Y also redoes. History includes frame content, type, addition, removal, and starter changes with their selection. Frame navigation preserves the redo history, and a new edit clears it.

Prepare each draft independently through the existing library API and center the result on the playground's 52-column by 20-row grid. Track accepted output by frame so an invalid draft leaves the others available for inspection. The website schedules preview dwell and calls the display controller's `show(index)`. This gives the editor a defined end for one-shot playback and a visible frame position while retaining library rendering and transitions.

Keep the starters, editor state, and preview scheduling inside the website. The image examples use the site's filled SVG presets. Custom input assets, sharing, and export are future features in the v2 plan.

## Implementation

1. [x] Define starter sequences and per-frame preparation in [the playground model](../../site/lib/playground.ts). Check that all starter frames fit the common grid.
2. [x] Build the frame controls and connect them to the [playground editor](../../site/components/playground.tsx). Check adding beyond three frames, frame navigation, removal and undo, and preserving edits when cancelling a starter change.
3. [x] Update [the preview hook](../../site/components/playground/useNanodesDisplay.ts) to render valid drafts, track the current frame, and cancel scheduled playback on changes and cleanup. Check that Instant and reduced-motion playback give each frame time on screen.
4. [x] Update [the architecture guide](../architecture.md#website) and [README playground section](../../README.md#playground). Review the production page and record the results.

## Verification

- Run `npm run site:build` for the production export and website type checks. Choose additional checks from the [verification guide](../development.md#verification) if the affected area expands.
- In Chromium, try all three starters, add and rearrange mixed frames, remove and undo, and exercise the empty state. Verify keyboard focus after each structural edit, starter replacement confirmation, and error recovery while editing a valid frame elsewhere.
- Preview in Shimmer and Instant. Check frame order and dwell, pause and replay, explicit looping, reduced motion, and cleanup after changes. Check the narrow layout with touch emulation and review the desktop layout and hero interaction.

### Results

- `npm run site:check` and `npm run site:build` passed, including TypeScript checks and the production export. `npm test` passed two Node tests and seven Chromium tests.
- Chromium production checks covered all starters, adding and rearranging mixed frames, removing and undoing, the empty sequence, starter replacement, isolated validation, one preview mount, and hero activation. Checked keyboard navigation and focus in the Add frame menu and after adding or removing a frame.
- Chromium verified Shimmer and Instant playback in order, visible dwell, pause and resume, replay, looping, reduced-motion swaps, and pause on document visibility changes. Tested touch controls at 320px and checked preview bounds and distinct badge and transport targets across six widths from 320px to 1440px.
- Firefox and WebKit passed starter, keyboard playback, and hero smoke checks on the production export. Touch checks used emulation. Physical devices and screen readers remain unverified.
- The compact layout fits in 499px vertically at 1280px and 1440px wide. Chromium verified the grouped controls, starter dialog focus, repeated touch additions at 320px, and the add animation with standard and reduced motion. Firefox and WebKit passed the desktop and narrow layout and starter menu smoke checks.
- The updated layout places the heading outside the editor and the starter dropdown beside the tabs. Chromium, Firefox, and WebKit verified the single preview control group, playback indicator lifecycle, Loop wrapping, starter-dialog focus, and repeated additions in the narrow toolbar. The production build passed. Mobile checks used touch emulation.
- Single-line tab checks verified title/type icon alignment and matching selected colors. Chromium, Firefox, and WebKit passed keyboard undo/redo for consecutive deletions, content and type edits, starter replacement, selection recovery, redo invalidation, and the empty sequence. The history reducer passed focused Node assertions, and the production build passed.
