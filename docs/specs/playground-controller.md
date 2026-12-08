# Playground controller

**Status** — Scope agreed. Implementation and runtime verification are pending.

## Goal and scope

Help visitors explore Nanodes with their own content, colors, layout, and animation, then reuse those settings through the later export features. Build on the [sequence editor](sequence-editor.md) and follow the [development workflow](../development.md#features-and-substantial-changes).

This phase includes the agreed must-have and advanced capabilities below. Preserve the existing frame types, three starters, add/remove/select actions, single-line frame tabs, keyboard undo/redo, transition selector, Loop, and three-button transport. Keep library behavior and zero runtime dependencies unchanged.

Font selection, separate glow colors, badge theme/hover styling, automatic-start and pause-policy toggles, helper layout presets, and unsupported-character-policy controls are outside this phase. Exports, new effects, and raster input remain in the [v2 roadmap](v2-phase.md).

## Controls and placement

Use three accordion sections in the right panel: **Frame**, **Animation**, and **Appearance**. Only Frame opens initially; Animation, Appearance, and all advanced subsections start collapsed. Nest advanced controls inside their relevant section, and show only fields applicable to the selected content. Keep the preview and Previous / Play-Pause / Next controls on the left. Expanded settings scroll within the panel on laptops; phones use normal page scrolling.

### Frame

- **Text and captions** — Multiline input and left/center/right alignment. Support uppercase block letters A–Z, numbers, spaces, period, hyphen, slash, and line breaks; normalize lowercase.
- **SVG source and scale** — Keep presets and add custom filled SVG path data. Use the sampler's 0–24 coordinate space and 12-row silhouette raster. Scale must be positive and finite, with a default of 1; enlarging can crop within that raster.
- **Frame color** — Accept a valid CSS color and apply it to all content in that frame.
- **Advanced: spacing and wrapping** — Letter spacing, line gap, wrapping, and the gap between content nodes. Alignment and text spacing apply to each text node; content gap is shared between nodes within each frame.
- **Advanced: content nodes** — Add, remove, and arrange multiple text/SVG nodes within a frame. Keep the simple Text, Image, and Image + text choices convenient and preserve their draft content when switching types.
- **Advanced: grid** — Shared width and Auto or explicit height. Auto fits the tallest prepared frame; all mounted frames share one rectangular grid.
- **Advanced: accessible label** — Generate a meaningful label with an editable, nonempty override. Allow blank artwork when it has a meaningful label.

### Animation

- **Transition** — Keep Shimmer and Instant.
- **Animation duration** — Transition time in milliseconds; 0 produces an immediate change.
- **Frame interval** — Time between automatic advances in milliseconds, including transition time.
- **Click glyph to advance** — Enable click, tap, Enter, and Space through the same navigation action as Next.
- **Loop** — Keep the existing editor policy for repeating or finishing a sequence.

Use separate numeric duration and interval fields with clear units. Accept finite values within the package bounds: duration 0–2147483647 ms; interval 1–2147483647 ms. Explain that duration longer than interval can cause interrupted transitions, and preserve both values.

### Appearance

- **Display style** — Image or Text visual treatment, independently of frame content type.
- **Glyph size** — Responsive font-size cap through `--nanodes-font-size`.
- **Glyph glow** — Radius through `--nanodes-glow-radius`. The image treatment also has a separate ambient glow; zero radius changes the glyph shadow only.
- **Advanced: branding** — Toggle the attribution badge, enabled by default. Disabling it removes its link/tab stop without changing layout.

## Defaults and automatic behavior

Keep package defaults distinct from the editor's starting design. The [public types](../../src/types.ts), [frame preparation](../../src/frames.ts), [text preparation](../../src/text.ts), [display defaults](../../src/display-options.ts), and [stylesheet](../../src/styles.css) are the implementation references.

- Preserve the three starters, their content/colors, initial Image + text selection, and centered 52 × 20 layout. Seed text alignment as Center and wrapping as On. New SVG nodes use scale 1. Keep current responsive glyph sizing and glow initially.
- Use 320 ms duration and propose 3400 ms interval for new sessions, matching package timing defaults. This deliberately replaces the editor's current fixed 900 ms interval. Shimmer stays selected initially.
- Keep playback manually started and Loop off. Click glyph to advance starts on; Image display style and branding remain enabled. The mounted package normally enables autoplay, while the editor owns its playback scheduler.
- Package preparation defaults are 38 columns, automatic height, left alignment, letter spacing 1, line gap 1, and content gap 2. Retain the editor's explicit starting layout while exposing the agreed controls. Dimensions accept integers 1–512; spacing and gaps accept 0–512. Show contextual overflow errors.
- Keep strict unsupported-character validation fixed in the editor. Keyboard semantics, hover/focus holds, hidden-document/offscreen suspension, and reduced motion work automatically, without settings controls. Use IntersectionObserver where available with document visibility as the fallback. Reduced motion suppresses playback and makes manual changes immediate while retaining the user's animation choices.
- Loading a starter uses the existing replacement confirmation and preserves global grid, appearance, and animation settings. Include frame/node content and all editable settings in keyboard undo/redo. Selection and transport actions create no history entries; undo/redo stops playback and restores the design and selected frame.

## Interaction and playback contract

1. Glyph activation and Previous/Next navigate from the displayed frame, stop playback, select the destination tab, update its inspector/status, and use the chosen transition/duration. Tab selection inspects immediately.
2. Loop wraps both navigation directions. With Loop off, boundary actions do not advance. Keep an enabled glyph control reachable at a boundary with an accessible disabled state; click advance off or fewer than two frames removes its interactive tab stop and uses image semantics.
3. Enter advances on keydown; Space advances on release after a matching press, with scrolling suppressed. Ignore repeats and cancel pending input on blur or document hiding. Repeated activations target the newest frame and retain control focus.
4. Keep the attribution link as a sibling of the glyph. Its native new-tab action leaves frame selection and requested playback unchanged.
5. Play starts at frame one, Resume continues the paused frame, and Replay restarts after completion. Give the first frame a full interval; subsequent automatic steps use start-to-start timing. Let the final transition settle and provide a dwell interval before finishing one-shot playback.
6. Separate requested playback from automatic hover, glyph-focus, visibility, offscreen, and reduced-motion holds. Release temporary holds with a fresh interval. Explicit Pause persists; editing or manual navigation ends playback, and later visibility/focus changes cannot restart it.
7. Invalid frames remain selectable and show their own compatible last valid preview or an empty/error state. Full playback requires a valid sequence. Preserve deliberate blank lines and node gaps.

## Implementation approach

- **One navigation owner.** The package has no frame-change callback/index getter, and its `next()` always wraps. Keep internal `autoplay` and `advanceOnClick` off. Use a website-owned adapter on `.nanodes-glyph` to call shared navigation and manage accessible role, label, tab stop, input, and playback holds. Refresh accessible state after `show()`. Bind input directly to the glyph so badge activation stays independent.
- **Update by lifecycle.** Apply size/glow through host CSS and transition through `setTransition()`. Duration, variant, and branding require a validated replacement mount. Restore the displayed stable frame ID and focus, rebind input, and destroy the old display. Stop playback on mount-setting changes. Interval and interaction changes update the editor scheduler/adapter.
- **Prepare safely.** Use typed settings and stable frame/node IDs. Prepare frames independently, normalize to shared dimensions, and cache by content plus preparation settings. Preserve the centered starter treatment while retaining intentional whitespace. Reuse last valid output only when compatible with the current grid; one invalid frame must not hide valid peers. Debounce edits and validate paths/colors before replacing accepted output.
- **Own cleanup.** On replacement/unmount, cancel timers and pending keyboard input, remove adapter listeners, disconnect observers, and call `destroy()`. Avoid new library APIs or dependencies for this controller work.

## Ordered implementation plan

### Batch 1: six core controls

Deliver duration, interval, glyph activation, frame color, SVG scale, and text alignment together before adding further controls.

1. [ ] **Model and history** — Extend `site/lib/playground.ts` and `site/lib/playground-history.ts` with settings for these six controls. Preserve current frame IDs, type-specific drafts, and fixed grid. Verify defaults, undo/redo, independent errors, and cache invalidation.
2. [ ] **Shared navigation** — Update `site/components/playground.tsx` and `site/components/use-playground-preview.ts` with synchronized navigation and glyph input. Verify click/tap/Enter/Space, boundaries, repeated input, invalid destinations, badge isolation, and focus.
3. [ ] **Animation** — Add duration/interval controls and automatic playback holds in the preview hook. Verify first/final dwell, zero duration, Instant, long transitions, interruption, Loop, Pause/Resume/Replay, visibility, and reduced motion.
4. [ ] **Frame color, SVG scale, and alignment** — Add these controls to the existing frame inspector. Extract `site/components/playground-settings.tsx` as needed. Verify preset colors, valid/invalid CSS colors, scale bounds/cropping, alignment, selection, and history without changing existing content.

### Batch 2: remaining must-have controls

5. [ ] **Content and appearance** — Add multiline text/captions, custom SVG paths, Image/Text display style, and glyph size/glow. Verify line breaks, path validation and recovery, both variants, CSS changes without resampling, and remount selection/focus.

### Batch 3: advanced capabilities

6. [ ] **Advanced settings** — Add grid width and Auto/explicit height, letter spacing, line gap, wrapping, content gap, ordered content nodes, label overrides, and branding. Introduce stable node IDs and extend configuration/history as needed. Verify auto/fixed rows, bounds, whitespace, type switching, independent errors, node ordering, label semantics, branding/tab order, and cleanup.

### Completion

7. [ ] **Review and document** — Refine scoped styles in `site/app/globals.css` and component styles. Add focused regression coverage, update `README.md` and `docs/architecture.md` where behavior changes, and complete the checks below. Keep current button backgrounds, selected fills, shared icons, and the requested outline treatment.

Review and verify each phase before proceeding. All selected capabilities, including advanced composition, belong to completion of this feature.

## Acceptance and verification

- [ ] Every control listed above updates accepted output; no excluded control has been added. Content, labels, colors, composition, dimensions, and styles survive history and starter changes according to the stated rules.
- [ ] Glyph, tabs, inspector, status, and transport stay synchronized across manual/automatic navigation, Loop boundaries, invalid drafts, remounts, and history. Badge activation remains independent.
- [ ] Timing, interruption, temporary holds, explicit pause, and reduced motion follow the playback contract. Disabled click advance and branding produce the expected semantics and tab order.
- [ ] Review the production website in Chromium at 13-inch laptop/short-window sizes, 320px touch-emulated widths, zoom, light/dark themes, and keyboard input. Check core navigation in Firefox/WebKit. Record actual browsers and any physical-device or screen-reader checks left unperformed.
- [ ] Repeated edits/remounts/unmounts and multiple instances have the expected DOM/badge counts without duplicate events, timers, or observers. Check representative large grids and complex paths for responsiveness.
- [ ] Run `npm run site:check` during implementation, then `npm test` and `npm run site:build` for completion. If library/API/build scope changes, use `npm run verify` and an installed packed consumer. Follow the [verification guide](../development.md#verification).

The existing Playwright fixtures exercise the package. Controller regression checks must also load the actual production website export using the existing Playwright dependency; add only the scoped server/config needed for those checks.

## Current checkpoint

The narrowed control inventory, package defaults, existing preview/history code, documentation links, and implementation order have been reviewed. Implementation starts with step 1. Runtime and browser verification remain pending; this planning update changes no package or website behavior.
