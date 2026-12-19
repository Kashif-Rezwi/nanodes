# Raster image input and single-image starter

## Goal

Turn a local PNG or JPEG into a single-color glyph design that can be previewed on the playground grid and downloaded as a styled PNG for a README or documentation page. Add a starter that demonstrates the entire flow from a source image to a static banner.

## Proposed behavior

1. In the **Frame** inspector, use **Image** mode and choose a **PNG or JPEG** source. The file picker shows the filename and image dimensions once loaded. **Replace image** opens the same picker. A successful import is one undoable edit. Reuse the accessible label field with a generic fallback independent of the filename. Existing SVG sources stay available under **SVG**.
2. Sample the image into the current grid with aspect ratio preserved and the full image centered. Fit the source inside both limits in fixed-height mode. In Auto height, derive the row count from the image aspect ratio and grid width, with a ceiling of 512 rows. Use the renderer's approximate cell width-to-height ratio when fitting so a round image looks round on screen. Upsizing the grid resamples the source data, independent of viewport size and glyph font size.
3. Map tone to a small ramp such as spaces, `░`, `▒`, `▓`, and `█`. **Dark details** is the default for dark marks on light backgrounds. **Light details** reverses the tone for light subjects on dark backgrounds. PNG alpha attenuates glyph density and fully transparent pixels always stay blank. JPEGs use full opacity and respect the camera's orientation. The existing frame color controls the output ink.
4. Keep the existing **Download frame as PNG** action and numbered filename. The download uses the selected frame's settled glyph rows and existing background, glow, color, and branding settings. Selection and playback remain in place when downloading. The result is the rendered glyph banner.
5. Add an opt-in **README banner** starter with one frame and an editable accessible label. Use an original dark Saturn illustration with a diagonal orbit and a few stars on a transparent PNG to demonstrate aspect ratio, fine detail, and alpha. Keep the source asset in `site/` and use the same import and sampling code as uploads. The existing project-switcher example stays the default.

## Approaches and decision

- **Sample pixels directly into glyph density.** This retains tonal detail from photos and preserves alpha with a small browser-only pipeline. Tracing to SVG could suit flat logos but would discard tonal detail or require substantially more processing and tuning.
- **Keep a bounded, reusable copy of the source pixels in editor state.** This lets grid edits resample the source and gives undo and redo stable snapshots. Share that immutable data across edits and discard the original file after normalization. Keeping only the first glyph grid would make larger grids reuse already quantized data.
- **Export prepared glyph frames when a sequence contains raster.** Feed the validated sequence to the existing runtime and five framework templates. Embed settled rows, labels, colors, and display settings. This makes the result portable without shipping the user's source image or asking the consumer to decode it. Text and SVG sequences continue to export as editable scenes. Describe raster output as prepared glyph rows near the copy action.

## Constraints and acceptance criteria

- [x] PNG and JPEG decode locally in the browser. Use the file signature and image dimensions to reject unsupported inputs and oversized files before full-size decoding. Start with proposed limits of 10 MiB, 8,192 pixels per side, and 16 megapixels. Keep a bounded normalized sample of at most 512 × 512 pixels and release temporary decode resources on success, failure, or cancellation.
- [x] The image fits the grid without stretching or clipping. Transparent, translucent, and opaque areas render distinctly. The result is rectangular at supported grid sizes, including narrow fixed grids and Auto height. An import or tone choice that yields a blank result gives a field-level explanation.
- [x] Pending imports gate the affected exports. Corrupt, unsupported, oversized, or fully transparent replacements leave the previous design intact and say so. A cancelled or superseded decode cannot overwrite a newer import, frame edit, removal, or starter selection. Sequence-only settings edits preserve an in-flight user image import, and its accepted result joins the latest design and history. A failed first import provides an actionable error.
- [x] Raster frames work in sequences with existing text and SVG frames. The raster picker is scoped to Image mode in this phase. Image + text continues to use SVG. Existing sequence settings and undo/redo work with imported frames.
- [x] The single-image starter opens with one static frame and an accessible name. Reset Frame Defaults restores the original Saturn file and its tone after replacement. The picker, errors, tone control and PNG action work on a narrow phone layout and with a keyboard. Reduced motion follows the existing preview behavior.
- [x] The selected-frame PNG matches the settled grid and applicable appearance. A sequence with raster copies in all five existing formats with the same frame order, labels, colors, display settings, and playback. The copied source contains glyph rows and omits the original file and filename.

## Implementation plan

1. **Build a bounded browser decoder and sampler.** Add a raster module under `site/lib/playground/` for header validation, decode and normalization, aspect-aware fit, and tone mapping. Verify it with transparent and translucent PNGs, JPEGs in both orientations, a tone gradient, extreme aspect ratios, and malformed or oversized inputs.
2. **Connect the editor.** Extend `types.ts`, `playground.ts`, the control registry and the Frame inspector with the new image source. Reuse the current frame-preparation and centering pipeline by producing the existing `GlyphFrame` shape. Account for fixed height in the raster preparation cache so changing it resamples raster frames. Commit successful imports through editor history and guard asynchronous results against obsolete requests.
3. **Integrate export.** Keep `banner.ts` as the selected-frame PNG renderer and feed it the accepted raster frame through the existing canvas action. In `code.ts`, pass prepared frames through the existing framework wrappers for sequences with raster. Check that both export actions use the current validated design, including changes to grid size and tone.
4. **Add the single-image starter.** Create the original PNG asset, add it to the starter picker, and demonstrate loading it, adjusting its grid or color, and downloading a README-ready banner.

## Verification and review

Build the production site and run the built playground suite in Chromium, Firefox, and WebKit. Check orientation, transparency, tone, fixed and Auto grid fitting, single and mixed sequences, undo and redo, decode cancellation and replacement errors. Verify keyboard input, 320 px layout, and reduced motion. Compare the downloaded PNG to the accepted glyph grid and appearance and run a copied mixed-sequence snippet in a fresh consumer. Check the five copied formats and keep the existing SVG/text export tests. The browser fixtures use generated transparency and tonal patterns and an EXIF-rotated JPEG.

- Node 24.14.1 passed the site type check and `npm run verify`. The final site build passed after updating Astro serialization.
- All 87 built playground tests passed across Chromium, Firefox, and WebKit. Checks covered PNG alpha and tone, JPEG orientation, obsolete and rejected imports, fixed and Auto grids, history, numbered PNGs, all Copy code formats, and the one-frame Saturn starter. A Chromium visual review checked the starter at desktop and 320 px widths.
- JavaScript, React, Astro, Vue, and Svelte snippets copied from the built editor compiled in a temporary consumer of the local npm tarball. Chromium confirmed exact settled frames, autoplay, activation, hover resume, wrapping, and cleanup for the mixed sequence. Astro uses ASCII-escaped glyph data in the HTML attribute so it decodes consistently on pages without a UTF-8 declaration.

The work belongs in `site/` and uses existing browser and Nanodes APIs. Gallery, launch assets, SVG tracing, remote URLs, and file persistence across sessions are outside this phase.

### Raster review follow-up

On Node 24.14.1, `npm run verify` and all 87 built playground tests passed again across Chromium, Firefox, and WebKit. Reset reproduced the original Saturn PNG byte for byte and the same copied code, and undo and redo switched between the replacement and original. A fully transparent PNG left the previous JPEG and both export actions available. A height-only edit resampled raster without any SVG canvas reads. All five actual clipboard formats compiled and played the mixed sequence in the temporary consumers.

The final review fixes were verified again through the 141-test cross-browser site suite and all five temporary consumers. A Chromium boundary check rejected a file above 10 MiB while retaining Saturn. Images measuring 4,000 × 4,000, 1 × 8,192, and 8,192 × 1 all produced rectangular 512 × 512 glyph grids and numbered PNG downloads capped at 2,048 px on the longer axis.

## Risks and rollback

Dense photos can lose detail at small grid sizes. Use the starter and a photographic fixture to tune the density ramp and document the effect of grid size. Compare orientation and PNG fidelity across engines before shipping. The upload source and starter can be withdrawn together through site changes while retaining the shared PNG renderer and package API.
