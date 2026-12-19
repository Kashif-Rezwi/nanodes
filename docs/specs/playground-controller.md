# Playground controller

**Status** — The registry-driven inspector ships the core controls and advanced settings below. The ordered multi-node editing UI remains a v2 follow-up.

## Goal and scope

Help visitors explore Nanodes with their own content, colors, layout, and animation, then reuse those settings through the later export features. Build on the [sequence editor](sequence-editor.md) and follow the [development workflow](../development.md#features-and-substantial-changes).

This phase includes the agreed must-have and advanced capabilities below. Preserve the existing frame types, three starters, add/remove/select/reorder actions (bounded to 1–24 frames), single-line roving-`tabindex` frame tabs with pinned add and visible Undo/Redo buttons, keyboard undo/redo with rapid-edit coalescing, transition selector, Loop, and three-button transport with a tabular frame readout. Keep library behavior and zero runtime dependencies unchanged.

Font selection, separate glow colors, badge theme/hover styling, pause-policy toggles, helper layout presets, and unsupported-character-policy controls are outside this phase. Exports, new effects, and raster input remain in the [v2 roadmap](v2-phase.md).

## Controls and placement

The right panel has four sections named **Frame**, **Animation**, **Appearance**, and **Advanced**, each showing a concise visual scope label (`01 / 03`, `Sequence`, `Grid + frame`) and a one-click section reset when modified. Only Frame opens initially. Advanced groups sequence-wide grid/display settings ahead of per-frame overrides. The preview sits on the left, with the transport dock inside the canvas. Expanded settings scroll within the panel above 880 px. At widths up to 880 px the inspector stacks beneath a compact sticky preview stage, falling back to static flow at heights up to 520 px.

### Frame

- **Text and captions** — Multiline input and left/center/right alignment. Support uppercase block letters A–Z, numbers, spaces, period, hyphen, slash, and line breaks; normalize lowercase.
- **SVG source and scale** — Keep presets and add custom filled SVG path data. Switching presets adopts the new preset's default color only when the frame has not been custom-colored. Use the sampler's 0–24 coordinate space and 12-row silhouette raster. Scale must be positive and finite, with a default of 1; enlarging can crop within that raster.
- **Frame color** — Choose a roving-`tabindex` swatch, enter three or six hex digits (committing on 6 digits, Enter, or blur, and reverting incomplete drafts on blur), or use the custom color popover. Apply the color to all content in the frame.
- **Content nodes** — Store ordered text/SVG nodes with stable IDs and retain alternate content when switching modes. Adding, removing, and reordering individual nodes is planned for v2.

### Animation

- **Transition** — Choose Shimmer, Seeded scatter, Ordered dither, Clustered dissolve, or None. Reset restores Shimmer. See the [dissolve specification](cell-by-cell-dissolve.md) for behavior and package requirements.
- **Animation duration** — Transition time in milliseconds; 0 produces an immediate change.
- **Frame interval** — Time between automatic advances in milliseconds, including transition time.
- **Click glyph to advance** — Enable click, tap, Enter, and Space through the same navigation action as Next.
- **Loop** — Keep the existing editor policy for repeating or finishing a sequence.

Use separate sliders and numeric readouts for duration (0–1200 ms) and interval (500–8000 ms). Preserve both values when duration exceeds the interval. A new frame can interrupt the current transition.

### Appearance

- **Display style** — Image or Text visual treatment, independently of frame content type.
- **Glyph size** — Responsive font-size cap through `--nanodes-font-size`.
- **Glyph glow** — Radius through `--nanodes-glow-radius`. The image treatment also has a separate ambient glow; zero radius changes the glyph shadow only.

### Advanced

- **Spacing and wrapping** — Letter spacing, line gap, wrapping, and the gap between content nodes. Alignment and text spacing apply to each text node; content gap is shared between nodes within each frame.
- **Grid** — Shared width and Auto or explicit height. Auto fits the tallest prepared frame; all mounted frames share one rectangular grid.
- **Accessible label** — Generate a meaningful label with an editable, nonempty override. Allow blank artwork when it has a meaningful label.
- **Autoplay** — Starts playback when enabled and requests playback after subsequent starter loads.
- **Branding** — Toggle the attribution badge, enabled by default. Disabling it removes its link/tab stop without changing layout.

## Defaults and automatic behavior

Keep package defaults distinct from the editor's starting design. The [public types](../../src/types.ts), [frame preparation](../../src/frames.ts), [text preparation](../../src/text.ts), [display defaults](../../src/display-options.ts), and [stylesheet](../../src/styles.css) are the implementation references.

- Preserve the three starters, their content/colors, initial Image + text selection, and centered 52 × 20 layout. Seed text alignment as Center and wrapping as On. New SVG nodes use scale 1. Start with an 18 px glyph-size cap and 12 px glyph glow. Fit the artwork to the available stage width and height.
- Use 320 ms duration and 3400 ms interval for new sessions, matching package timing defaults. Shimmer stays selected initially.
- Start with Loop and Autoplay on. Enabling Autoplay starts the valid sequence and requests playback after subsequent starter loads. Click glyph to advance starts on. The editor owns its playback scheduler and keeps the displayed frame in sync with the inspector.
- Package preparation defaults are 38 columns, automatic height, left alignment, letter spacing 1, line gap 1, and content gap 2. Retain the editor's explicit starting layout while exposing the agreed controls. Dimensions accept integers 1–512; spacing and gaps accept 0–512. Show contextual overflow errors.
- Keep strict unsupported-character validation fixed in the editor. Keyboard semantics, pointer-hover holds, hidden-document/offscreen suspension, and reduced motion work automatically. Use IntersectionObserver where available with document visibility as the fallback. Reduced motion suppresses playback, keeps Play focusable with an explicit status notice, and makes manual changes immediate while retaining the user's animation choices.
- Loading a starter uses the existing replacement confirmation and preserves global grid, appearance, and animation settings. Include frame/node content, frame reordering (`Alt+ArrowLeft`/`Alt+ArrowRight`), and all editable settings in undo/redo, coalescing rapid consecutive edits to the same control within 500 ms (up to 100 entries). Selection and transport actions create no history entries; undo/redo stops playback and restores the design and selected frame.

## Interaction and playback contract

1. Glyph activation and Previous/Next navigate from the displayed frame, select the destination tab, and use the chosen transition and duration. Glyph activation preserves playback intent. The Previous and Next buttons stop playback for inspection. Tab selection inspects immediately.
2. Loop wraps both navigation directions. With Loop off, boundary actions do not advance. Keep an enabled glyph control reachable at a boundary with an accessible disabled state; click advance off or fewer than two frames removes its interactive tab stop and uses image semantics.
3. Enter advances on keydown; Space advances on release after a matching press, with scrolling suppressed. Ignore repeats and cancel pending input on blur or document hiding. Repeated activations target the newest frame and retain control focus.
4. Keep the attribution link as a sibling of the glyph. Its native new-tab action leaves frame selection and requested playback unchanged.
5. Play and Resume continue from the current frame. Replay, or Play at the final frame with Loop off, restarts at the first frame. Give the first frame a full interval; subsequent automatic steps use start-to-start timing. Offer Replay after both the final transition and its dwell interval have elapsed, including while the pointer remains over the glyph.
6. Separate requested playback from glyph-hover, active inspector interactions, pending or invalid preparation, raster input, visibility, offscreen, and reduced-motion holds. Immediate controls release their hold after activation or pointer release, including when focus remains. Multi-step text edits and open dropdowns or color pickers retain their hold until completion or dismissal. Explicit Pause persists across glyph activation and inspector edits, and cancels queued replays. Frame-specific reset actions follow the same interaction policy as other immediate controls. Selecting frames, structural edits and history navigation stop playback for inspection.
7. Invalid frames remain selectable and show their own compatible last valid preview or an empty/error state. Full playback requires a valid sequence. Preserve deliberate blank lines and node gaps.

## Implementation approach

- **One navigation owner.** The package has no frame-change callback or index getter. Keep internal `autoplay` and `advanceOnClick` off. Use a website-owned adapter on `.nanodes-glyph` to call shared navigation and manage accessible role, label, tab stop, input, and playback holds. Refresh accessible state after `show()`. Delegate input from the stable host and check the glyph target so badge activation stays independent.
- **Update by lifecycle.** Apply size/glow through host CSS and transition through `setTransition()`. Duration, variant, and branding require a validated replacement mount. Restore the displayed stable frame ID and focus, rebind input, and destroy the old display. Preserve the playback request during mount-setting changes and resume after validation. Interval and interaction changes update the editor scheduler/adapter.
- **Prepare safely.** Use typed settings and stable frame/node IDs. Prepare frames independently, normalize to shared dimensions, and cache by content plus preparation settings. Preserve the centered starter treatment while retaining intentional whitespace. Reuse last valid output only when compatible with the current grid; one invalid frame must not hide valid peers. Debounce edits and validate paths/colors before replacing accepted output.
- **Own cleanup.** On replacement/unmount, cancel timers and pending keyboard input, remove adapter listeners, disconnect observers, and call `destroy()`. Avoid new library APIs or dependencies for this controller work.

## Implementation

1. Keep the sequence strip above the stage, with transport docked inside its lower edge and the inspector alongside. At widths up to 880 px the inspector stacks below a compact sticky preview stage, falling back to static flow at heights up to 520 px.
2. Use [root design tokens](../../site/app/tokens.css), [shared UI primitives](../../site/components/ui/), and [editor controls](../../site/components/playground/primitives/) for geometry, keyboard behavior, readouts and focus treatments.
3. Keep document history pure and [display lifecycle](../../site/components/playground/useNanodesDisplay.ts) in the browser. Record the update strategy with each edit so undo and redo use the same update path.
4. Add an inspector setting by binding a descriptor in the [control registry](../../site/lib/playground/controlRegistry.ts). The renderer groups core controls by section and displays every visible advanced descriptor in the Advanced section. Preparation and mount edits share an 80 ms debounce. Appearance variables and controller updates take effect immediately.

## Acceptance and verification

Run `npm run site:check` and `npm run verify` from the repository root using Node 24. The latter builds the production export. With that export in place, run the editor tests:

```sh
npx playwright test -c site/tests/playwright.config.mjs
```

The [editor suite](../../site/tests/playground.spec.mjs) covers native glyph input, selection, shortcuts, starter replacement, invalid-frame recovery, live styling, remounts, playback holds and responsive control geometry. Pass `--browser all` to exercise installed Chromium, Firefox and WebKit engines. The fixture serves `site/out/` on loopback port 4174.

### Verification record

- Node 24 passed `npm run verify`, including the two Node tests, seven package browser tests, package dry run and static website build with TypeScript checking.
- Twelve production-editor scenarios passed in each of Chromium, Firefox and WebKit (36 runs). These include undo/redo after pointer and keyboard edits, restoring the last frame, starter replacement, per-frame recovery, mount identity for CSS edits, and synchronization during manual and automatic playback.
- Before-and-after screenshots of the editor and its expanded Advanced panel were pixel-identical at 1440 and 320 px viewport widths.
- Responsive checks covered 320, 768, 1024 and 1440 px widths. Reduced motion and document visibility were emulated, and offscreen suspension was exercised by scrolling the real stage out of view. Testing used desktop browser engines. Physical-device and screen-reader checks remain unperformed.
