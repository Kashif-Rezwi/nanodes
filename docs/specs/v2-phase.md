# Nanodes v2 product plan

## Goal

Help developers make a glyph design with their own content and colors, then put it on a website, in documentation, or in a GitHub profile or project README. Use the landing page to show what those results look like in context. Choose the npm version when the release scope is ready.

## Starting point

Nanodes already prepares block text and filled SVG paths on a shared glyph grid. Canvas samples SVG paths in the browser, text preparation also works at build time, and the display controller animates glyph rows in the DOM. The website has a playground, framework recipes, and published npm imports to build on. Keep editing, export, and demo UI in the website. Preserve the package’s existing behavior and zero runtime dependencies. See [architecture](../architecture.md), [integration recipes](../integrations.md), and the [current release](../roadmap.md#current-release).

## Create and preview

1. [x] **[Playground sequence editor](sequence-editor.md)** — Start with an editable Text, Image, or Image + text example. Add, arrange, and remove frames in one list. **Done when** visitors can edit and preview the full sequence on narrow screens and with keyboard input, and each invalid draft identifies what to fix. Builds on the [live two-frame editor](live-two-frame-editor.md).

2. [ ] **[Playground controller](playground-controller.md)** — Extend the editor with the agreed must-have and advanced capabilities. Preserve its existing starters, frame workflow, transport, transitions, Loop, and keyboard history.

   - **Frame** — Multiline text and alignment, frame color, custom SVG paths, and SVG scale.
   - **Animation** — Animation duration, frame interval, and synchronized glyph click/tap/keyboard advance.
   - **Appearance** — Image/Text display style, glyph size, and glyph glow.
   - **Advanced, nested within the relevant sections** — Grid width and Auto/explicit height; letter spacing, line gap, wrapping, and content gap; multiple ordered text/SVG nodes; accessible label overrides; branding toggle.

   Only Frame opens initially. Deliver duration, interval, glyph activation, frame color, SVG scale, and text alignment first, then the remaining must-have controls, then the advanced capabilities. All three batches belong to controller completion.

   Keep validation, keyboard semantics, hover/focus holds, visibility protections, and reduced motion automatic. **Done when** the scoped controls work together and the [controller acceptance checks](playground-controller.md#acceptance-and-verification) pass. Later code, link, and static exports must carry the applicable settings.

## Reuse and share

3. [ ] **Copy code** — Generate an embeddable JavaScript example from the accepted preview, with the npm and stylesheet imports, host markup, settings, and lifecycle cleanup. Link to the existing framework recipes. **Done when** the copied code reproduces the preview in a fresh npm consumer.
4. [ ] **Copy link** — Restore the same frames and settings from a playground URL. Validate incoming values and provide a usable starting preset for invalid links. **Done when** a fresh browser session opens the same design from the copied link.
5. [ ] **Download PNG and copy Markdown** — Export the selected frame as a static, styled banner. Supply Markdown with meaningful alt text, a repository-relative image path, and a link to the live preset. **Done when** the downloaded image matches the selected frame and the Markdown renders as a clickable banner in a GitHub README.

## Demonstrate and refine

6. [ ] **Landing-page use-case gallery** — Show four examples drawn from real uses. Each opens its exact preset in the playground.

   - **Portfolio hero** — A personalized name or mark in the creator’s colors.
   - **Project switcher** — Selecting a project changes its glyph silhouette and caption through `show(index)`.
   - **Documentation header** — A branded illustration with an optional click-to-advance demo.
   - **GitHub profile or project README** — A static banner linked to its live preset.

   **Done when** each example works on desktop and mobile and opens the matching preset.

## Prepare the public demo

7. [ ] **Quickstart and contribution entry point** — Add a short path from the gallery to installation and the relevant integration recipe. Document how to contribute an original starter sequence.
8. [ ] **Launch material** — Capture a short LinkedIn demo showing a use case, a live edit, and the result running elsewhere. Outline a technical follow-up on Canvas sampling, DOM playback, reduced motion, and cleanup. Use feedback to guide the next expansion.

## Follow-up features

9. [ ] **Cell-by-cell dissolve** — Add one animated alternative to Shimmer and compare both on the same two frames. Verify that interruptions settle on the latest frame and reduced motion reaches the target immediately.
10. [ ] **Raster image input** — Explore local PNG/JPEG sampling into the existing glyph grid if feedback points to photo or bitmap use cases. Treat this as input work separate from downloading a PNG of a glyph design. Use feedback to prioritize additional effects or framework-specific packages.
11. [ ] **Single image playground example** — Show how one image becomes pixel-style Nanodes artwork for a GitHub README intro or documentation. The starter menu lists it as planned. Decide the source image and export workflow during design, using the raster input and static export work above.

## Working through the plan

Complete the [controller plan](playground-controller.md) next, then continue with Copy code and the other reuse features. For each feature, define the implementation and checks in the [feature specification format](feature-spec.md), then build, verify, and review it before moving on. Check the affected flow on a narrow screen, with keyboard input, and with reduced motion. Use the [repository verification guide](../development.md#verification) to choose the build and test commands for that feature.
