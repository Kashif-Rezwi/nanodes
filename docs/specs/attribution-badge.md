# Built-in attribution badge

## Goal

Let visitors discover Nanodes from any mounted display using the official mark and a link to the library website.

## Non-goals

- Portfolio migration and package publishing.
- Changes to prepared glyph data, transitions, or the website's assets.

## Acceptance criteria

- Image and text mounts each include one badge by default. `branding: false` preserves the embed footprint and tab order.
- The badge and glyph control have independent names and activation. The link describes its new-tab behavior, while glyph activation still advances frames.
- The badge expands inward from the logo on hover and keyboard focus, revealing “Explore” and a new-tab arrow within the link. Both states fit typical narrow embeds in light and dark themes. Multiple mounts can use different settings and clean up independently.
- The website hero advances on visitor input, with distinct keyboard focus for its glyph and badge controls at desktop and mobile widths.
- The packed package renders the mark and styles through `nanodes` and `nanodes/styles.css`. The README and changelog document the default and opt-out.

## Approaches and decision

Keep layout on the display root and move glyph semantics and input handling to an inner control. The badge is a sibling of that control, so native link activation needs no event interception. Inline the existing block-letter N path so the package can ship it through the current module and stylesheet exports with no asset request or new build step.

## Implementation plan

1. Add the typed, validated mount option and render the link in the display's owned DOM.
2. Style the link, its hit area, and the label without adding space to the display.
3. Add focused Chromium coverage for layout, tab order, input, and cleanup. Document the API and release behavior.
4. Run the full verification gate. Install the tarball in a temporary consumer and review the browser states.

## Verification and review

Use the [verification guide](../development.md#verification). Check ordinary and narrow widths, light and dark color schemes, and both display variants. Verify mouse, keyboard, and emulated touch activation independently of glyph selection.

- `npm run verify` passed on Node.js 24 with nine tests, the package dry run, and the production website build.
- A fresh tarball install resolved the public ESM and CSS exports. The package excludes the website, tests, and design preview. The badge renders the inline mark without an image request.
- Chromium verified 180px image and text fixtures in both themes, mixed branding settings, tap and keyboard activation, and destroy/remount. The opt-out matched the original glyph output and geometry.
- Chromium, Firefox, and WebKit verified the hero at 375px and 1280px. The checks covered user-initiated glyph advance, distinct glyph and badge focus, reduced motion, and new-tab navigation.
- Touch was emulated in Chromium. Physical touch devices and screen readers were outside these checks.

## Risks and rollback

Hosts with a tightly filled glyph grid can opt out if they need the entire corner clear. The option applies per mount and requires no change to frame preparation.
