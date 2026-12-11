# Live two-frame editor

**Status** — Implemented and verified as the first iteration. The [sequence editor](sequence-editor.md) records the next iteration, and the [playground controller](playground-controller.md) describes the current editor.

## Goal

Let a first-time visitor create and replay a personalized glyph transition in the existing playground. They can choose the artwork at both ends and see each edit before playing it.

This was the first iteration of the [v2 product plan](v2-phase.md).

## User experience and acceptance criteria

- [x] **Edit both endpoints.** Start and End share one editor pane and one preview. Each endpoint supports Text, Shape, and Shape + Caption independently. Use the existing Spark, Orbit, and Blocks presets. Initialize Start with `HELLO WORLD` and End with Spark and the caption `CREATE` so the first preview is ready to play. Switching endpoints preserves both drafts and shows the selected endpoint.
- [x] **See live edits.** Update the selected frame as the visitor types and play the transition on demand. Keep one bounded preview area as text wraps or the frame type changes. Support the existing block alphabet and display its character hint beside text and caption inputs.
- [x] **Recover from invalid input.** Blank or unsupported text and captions, overflow, and preparation failures keep the last valid preview visible. Identify the field to fix where possible. After correction, the latest valid pair appears without a separate Apply action. Keep playback unavailable while a draft is invalid.
- [x] **Replay predictably.** Play transition runs Start → End every time, including replays from End or during an active animation. It uses the latest valid draft, including any edit still waiting to be prepared. Keep Shimmer and Instant. Playback leaves the editor selection and keyboard focus where the visitor placed them. Switching endpoints or editing again brings the preview back to the endpoint being edited.
- [x] **Control motion and input.** Keep Autoplay as an explicit, default-off option. Selecting an endpoint, editing content, or starting a manual replay turns it off. Reduced motion disables autoplay and makes manual transitions settle immediately. Frame selection, editing, and playback work by keyboard and touch, with visible focus and readable feedback.
- [x] **Preserve the landing page.** The existing hero still advances on visitor input, and the playground remains reachable at `#playground`. Repeated edits leave one mounted preview and keep the controls usable at mobile widths.

## Approach

Use the website’s existing React and Mantine controls. A single inspector keeps the interaction and focus order stable on narrow screens. The playground owns the endpoint drafts, selected endpoint, and last accepted design. It converts the two drafts to `Scene` objects and prepares them together with `prepareFrames()`, which handles shared grid dimensions and supports mixed text and SVG content.

The playground centers each frame’s artwork on a 52-column by 20-row grid to keep the preview stable across content types. The editor retains the 32-character input limit and reports when a wrapped caption is too tall for the grid.

Reuse the existing display lifecycle and public controller. Mount a new preview when the accepted frame content changes, and destroy the old display during cleanup. Keep selection and transition changes on the existing controller. For replay, pause autoplay, set the transition to Instant, show Start, restore the chosen transition, and show End. This keeps deterministic replay in the website and uses the library’s existing reduced-motion behavior. See [display contracts](../architecture.md#display-contracts) and [controller methods](../../src/display.ts#L190).

## Implementation plan

1. [x] **Build the editor state and controls.** Update [Playground](../../site/components/playground.tsx) to store Start and End drafts and render the selected endpoint’s fields. Use the shapes from [site content](../../site/lib/content.ts). Keep the existing text limits and normalize supported lowercase text through the current preparation path. Check that switching between endpoints restores the right type, shape, and draft text.
2. [x] **Prepare and mount the accepted pair.** Validate both drafts before replacing the accepted preview. Coalesce rapid edits with a short delay, discard stale preparation work, and flush a pending edit when Play is pressed. Reuse the mounting and cleanup pattern in [GlyphDisplay](../../site/components/glyph-display.tsx). Show the selected endpoint immediately when inspecting or editing it. Keep the editor controls mounted during artwork updates. Check mixed frame heights, invalid → corrected input, rapid edits, and one preview instance after repeated changes.
3. [x] **Wire playback and accessibility.** Connect Play, Shimmer/Instant, and optional Autoplay to the controller. Give the endpoint selector, fields, and Play control accessible names and keyboard behavior. Associate errors with their fields and use accessible frame labels for the preview. Check repeat replay, editing while an animation runs, autoplay pause, and reduced motion.
4. [x] **Review the final page and docs.** Update the scoped playground styles in [globals.css](../../site/app/globals.css) and revise the [README playground section](../../README.md#playground) to describe the editor. Keep the hero’s existing rendering path. Run the completion checks below and record the results here before marking the v2 item complete.

## Verification and completion

- Run `npm run site:build` for the production export and TypeScript checks. Use `npm run site:check` for targeted feedback during development. Run `npm run verify` if implementation changes the shared library or its public API. See the [repository verification guide](../development.md#verification).
- Exercise the production playground in Chromium at narrow and desktop widths. Edit a text endpoint and a shape-with-caption endpoint, switch between them, introduce and correct invalid input, and verify that the last valid preview stays visible and a stale edit cannot replace it.
- Replay Shimmer twice from End, interrupt a replay, and check Instant and reduced-motion behavior. Assert the settled frame and the selected editor endpoint, and verify keyboard focus stays on the control used. Check Autoplay starts only when enabled and stops for explicit edits or replay.
- Check mobile touch targets, keyboard order, error association, preview layout, and hero click-to-advance. Record the actual browsers and results and add a focused regression check where the existing test setup can exercise the behavior.

### Results

- `npm run site:build` and all nine existing tests under `npm test` passed.
- Scripted Chromium checks on the production site covered both drafts, mixed frame types, invalid-input recovery, overflow, preparation failure recovery, rapid edits, repeat and interrupted replay, autoplay, single-instance rendering, keyboard focus, and hero click-to-advance.
- Chromium checks at 320px, 375px, 768px, 1024px, and 1440px covered layout, including emulated touch and reduced motion. Firefox and WebKit passed mixed-frame editing and keyboard replay smoke checks.
- Device testing used browser emulation. Screen reader and physical touch checks remain open.
