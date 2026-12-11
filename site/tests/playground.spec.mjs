import { test, expect } from '@playwright/test';

const frameButton = (page, name) => page.getByRole('button', { name, exact: true });
const stage = page => page.locator('.playground-main .nanodes-display');
const glyph = page => stage(page).locator('.nanodes-glyph');
const art = page => stage(page).locator('pre');
const counter = page => page.locator('.playground-counter');
const section = (page, name) => page.locator('.ui-section').filter({ has: page.getByRole('heading', { name }) });

async function numeric(page, label, value) {
  const readout = page.getByRole('spinbutton', { name: label + ' value' });
  await readout.fill(String(value));
  await readout.press('Enter');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/#playground');
  await expect(glyph(page)).toHaveAccessibleName('Spark: STUDIO. Next frame');
});

test('landing navigation, skip link and hero dock support keyboard and reduced motion', async ({ page, browserName }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await page.setViewportSize({ width: 601, height: 800 });
  await expect(nav.getByRole('link', { name: 'How it works' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'npm' })).toBeVisible();
  await page.setViewportSize({ width: 600, height: 800 });
  await expect(nav.getByRole('link', { name: 'How it works' })).toBeHidden();
  await expect(nav.getByRole('link', { name: 'npm' })).toBeHidden();
  await expect(nav.getByRole('link', { name: 'Playground' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'GitHub' })).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.keyboard.press(tab);
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  const hero = page.getByRole('region', { name: 'Small glyphs. Big personality.' });
  const dock = hero.getByRole('group', { name: 'Hero specimen controls' });
  await expect(dock.getByRole('button', { name: 'Play specimen' })).toBeDisabled();
  const first = hero.getByRole('button', { name: 'CREATE. Show next item' });
  const second = hero.getByRole('button', { name: 'EXPLORE. Show next item' });
  await first.press('Space');
  await expect(second).toBeVisible();
  await dock.getByRole('button', { name: 'Previous specimen' }).click();
  await expect(first).toBeVisible();
});

test('sticky preview keeps keyboard focus visible and resets return focus', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await frameButton(page, 'Advanced').click();
  const preview = page.getByRole('group', { name: 'Sequence preview' });
  const scale = page.getByRole('spinbutton', { name: 'SVG scale value' });
  await page.getByRole('combobox', { name: 'SVG preset' }).focus();
  await scale.evaluate(input => {
    const stage = document.querySelector('.playground-main');
    window.scrollBy({ top: input.getBoundingClientRect().top - stage.offsetHeight + 30, behavior: 'instant' });
  });
  await expect.poll(async () => (await preview.boundingBox()).y).toBeCloseTo(0);
  expect((await scale.boundingBox()).y).toBeLessThan((await preview.boundingBox()).height);

  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.keyboard.press(tab);
  await expect(scale).toBeFocused();
  await expect.poll(async () => {
    const { y, height } = await preview.boundingBox();
    return (await scale.boundingBox()).y >= y + height;
  }).toBe(true);

  const animation = frameButton(page, 'Animation');
  await animation.click();
  const interval = page.getByRole('spinbutton', { name: 'Frame interval value' });
  await numeric(page, 'Frame interval', 700);
  await frameButton(page, 'Reset Frame interval').press('Enter');
  await expect(interval).toBeFocused();
  await expect(interval).toHaveValue('3400');
  await numeric(page, 'Frame interval', 700);
  await frameButton(page, 'Reset animation defaults').press('Enter');
  await expect(animation).toBeFocused();
  await expect(interval).toHaveValue('3400');
});

test('glyph input, transport and frame strip select the same editable frame', async ({ page }) => {
  await expect(section(page, 'Animation').getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  await glyph(page).click();
  await expect(frameButton(page, 'Frame 2: ATLAS')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Caption', { exact: true })).toHaveValue('ATLAS');
  await glyph(page).focus();
  await page.keyboard.down('Space');
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await page.keyboard.up('Space');
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(glyph(page)).toHaveAttribute('aria-disabled', 'true');
  await glyph(page).press('Enter');
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await frameButton(page, 'Previous frame').click();
  await expect(frameButton(page, 'Frame 2: ATLAS')).toHaveAttribute('aria-pressed', 'true');
  await frameButton(page, 'Animation').click();
  await page.getByRole('switch', { name: 'Loop', exact: true }).check();
  await frameButton(page, 'Frame 3: TOOLKIT').click();
  await glyph(page).press('Enter');
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await page.getByRole('switch', { name: 'Click glyph to advance' }).uncheck();
  await expect(glyph(page)).toHaveAttribute('role', 'img');
  await glyph(page).click();
  await expect(counter(page)).toContainText('Frame 1 of 3');
});

test('mode drafts, additions, removal and starter replacement survive history', async ({ page }) => {
  const caption = page.getByRole('textbox', { name: 'Caption', exact: true });
  await caption.fill('HELLO\nWORLD');
  const mode = page.getByRole('radiogroup', { name: 'Mode', exact: true });
  await mode.getByRole('radio', { name: 'Image + text', exact: true }).press('ArrowRight');
  await expect(mode.getByRole('radio', { name: 'Text', exact: true })).toBeChecked();
  await expect(page.getByLabel('SVG preset')).toBeHidden();
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue('HELLO');
  await mode.getByRole('radio', { name: 'Text', exact: true }).press('ArrowLeft');
  await expect(caption).toHaveValue('HELLO\nWORLD');
  await frameButton(page, 'Add frame').click();
  await page.getByRole('menuitem', { name: 'Text', exact: true }).click();
  await expect(counter(page)).toContainText('Frame 4 of 4');
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toBeFocused();
  await frameButton(page, 'Remove frame 4: HELLO').click();
  await page.keyboard.press('Control+z');
  await expect(counter(page)).toContainText('Frame 4 of 4');
  await page.keyboard.press('Control+y');
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await frameButton(page, 'Starter examples').click();
  await page.getByRole('menuitemradio', { name: /Portfolio headline/ }).click();
  const dialog = page.getByRole('dialog');
  const confirm = dialog.getByRole('button', { name: 'Replace sequence' });
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toHaveCSS('box-shadow', 'none');
  await expect(confirm).toHaveCSS('box-shadow', 'none');
  await confirm.click();
  await expect(frameButton(page, 'Frame 1: DESIGNER')).toHaveAttribute('aria-pressed', 'true');
  await frameButton(page, 'Frame 1: DESIGNER').focus();
  await page.keyboard.press('Meta+z');
  await expect(frameButton(page, 'Frame 1: HELLO WORLD')).toBeVisible();
  await page.keyboard.press('Meta+Shift+z');
  await expect(frameButton(page, 'Frame 1: DESIGNER')).toBeVisible();
  await frameButton(page, 'Starter examples').click();
  await page.getByRole('menuitemradio', { name: /From code to cloud/ }).click();
  await expect(frameButton(page, 'Frame 1: Code brackets')).toHaveAttribute('aria-pressed', 'true');
});

test('frame tabs share the Mode icons and reveal removal without shifting the trailing slot', async ({ page, browserName }) => {
  const tab = frameButton(page, 'Frame 1: STUDIO');
  const remove = frameButton(page, 'Remove frame 1: STUDIO');
  const number = remove.getByText('01', { exact: true });
  const cross = remove.locator('svg');
  const mode = page.getByRole('radiogroup', { name: 'Mode', exact: true });

  await expect(number).toBeVisible();
  await expect(cross).toBeHidden();
  await expect(remove).toHaveCSS('width', '28px');
  await tab.hover();
  await expect(cross).toBeVisible();
  await expect(number).toBeHidden();
  await expect(remove).toHaveCSS('width', '28px');
  await page.mouse.move(0, 0);
  await expect(number).toBeVisible();

  await tab.focus();
  // macOS WebKit uses Option-Tab to reach all button controls.
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
  await expect(remove).toBeFocused();
  await expect(cross).toBeVisible();

  for (const label of ['Image + text', 'Text', 'Image']) {
    const option = mode.getByRole('radio', { name: label, exact: true });
    await option.check();
    const icon = option.locator('..').locator('.pg-frame-icon path');
    await expect(icon).toBeVisible();
    const selectedIcon = page.getByRole('group', { name: 'Frames', exact: true })
      .locator('button[aria-pressed="true"] .pg-frame-icon path');
    await expect(selectedIcon).toHaveAttribute('d', await icon.getAttribute('d'));
  }
});

  test('enforces 1–24 frame bounds, roving keyboard shortcuts, reordering and coalesced undo', async ({ page }) => {
    const firstTab = frameButton(page, 'Frame 1: STUDIO');
    await firstTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(frameButton(page, 'Frame 2: ATLAS')).toBeFocused();
    await expect(frameButton(page, 'Frame 2: ATLAS')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('End');
    const thirdTab = frameButton(page, 'Frame 3: TOOLKIT');
    await expect(thirdTab).toBeFocused();

    // Reorder Frame 3 left via Alt+ArrowLeft and keep focus on the moved tab.
    await page.keyboard.press('Alt+ArrowLeft');
    await expect(frameButton(page, 'Frame 2: TOOLKIT')).toBeFocused();
    await expect(frameButton(page, 'Frame 3: ATLAS')).toBeVisible();

    // Delete via keyboard down to the minimum 1 frame.
    await page.keyboard.press('Delete');
    await expect(counter(page)).toContainText('Frame 2 of 2');
    await expect(frameButton(page, 'Frame 2: ATLAS')).toBeFocused();
    await page.keyboard.press('Delete');
    await expect(counter(page)).toContainText('Frame 1 of 1');
    await expect(frameButton(page, 'Frame 1: STUDIO')).toBeFocused();
    await expect(page.getByRole('button', { name: /^Remove frame/ })).toHaveCount(0);
    await page.keyboard.press('Delete');
    await expect(counter(page)).toContainText('Frame 1 of 1');
    await expect(page.locator('.playground-status')).toContainText('Keep at least 1 frame in the sequence.');
    await expect(frameButton(page, 'Play sequence')).toBeDisabled();

    // Visible toolbar Undo / Redo restores frames while retaining button focus.
    const undo = frameButton(page, 'Undo');
    const redo = frameButton(page, 'Redo');
    await undo.click();
    await expect(counter(page)).toContainText('Frame 2 of 2');
    await expect(undo).toBeFocused();
    await redo.click();
    await expect(counter(page)).toContainText('Frame 1 of 1');
    await undo.click();
    await undo.click();
    await expect(counter(page)).toContainText('Frame 2 of 3');

    // Rapid continuous slider steps coalesce into a single undo entry.
    await frameButton(page, 'Appearance').click();
    const sizeSlider = page.getByRole('slider', { name: 'Glyph size' });
    await sizeSlider.focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    await expect(sizeSlider).toHaveValue('23');
    await undo.click();
    await expect(sizeSlider).toHaveValue('18');
  });

  test('the Explore badge sits inside the focus markers in both display styles', async ({ page, browserName }) => {
    const tabKey = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
    const previewGlyph = glyph(page);
    const explore = stage(page).getByRole('link', { name: 'Explore Nanodes' });
    const previous = frameButton(page, 'Previous frame');
    const play = frameButton(page, 'Play sequence');

    async function verifyPillSpacing() {
      await expect(explore).toHaveCSS('width', '100px');
      const spacing = await explore.evaluate(link => {
        const pill = link.getBoundingClientRect();
        const height = parseFloat(getComputedStyle(link, '::before').height);
        const label = link.querySelector('.nanodes-branding-label').getBoundingClientRect();
        const arrow = link.querySelector('.nanodes-branding-label svg').getBoundingClientRect();
        const mark = link.querySelector('.nanodes-branding-mark path').getBoundingClientRect();
        const center = rect => (rect.top + rect.bottom) / 2;
        return {
          paddingLeft: Math.round(label.left - pill.left),
          paddingRight: Math.round(pill.right - mark.right),
          arrowGap: mark.left - arrow.right,
          markOffset: Math.abs(center(mark) - (pill.bottom - height / 2)),
          arrowOffset: Math.abs(center(arrow) - center(mark)),
        };
      });
      expect(spacing.paddingLeft).toBe(8);
      expect(spacing.paddingRight).toBe(spacing.paddingLeft);
      expect(spacing.arrowGap).toBeGreaterThanOrEqual(8);
      expect(spacing.markOffset).toBeLessThan(0.5);
      expect(spacing.arrowOffset).toBeLessThan(0.5);
    }

    async function verifyFocusAndClearance() {
      await page.keyboard.press(tabKey);
      await previewGlyph.focus();
      await expect(previewGlyph).toHaveCSS('outline-style', 'none');
      const markers = await previewGlyph.evaluate(element => {
        const style = getComputedStyle(element, '::after');
        const display = element.closest('.nanodes-display').getBoundingClientRect();
        const badge = element.parentElement.querySelector('.nanodes-branding');
        const badgeRect = badge.getBoundingClientRect();
        const mark = badge.querySelector('.nanodes-branding-mark').getBoundingClientRect();
        const inset = parseFloat(style.right);
        const corner = parseFloat(style.getPropertyValue('--pg-focus-corner'));
        return {
          mask: style.maskImage,
          inside: badgeRect.left >= display.left + inset && badgeRect.top >= display.top + inset,
          horizontalGap: Math.round(display.right - inset - corner - badgeRect.right),
          verticalGap: Math.round(display.bottom - inset - corner - badgeRect.bottom),
          markRight: Math.round(display.right - mark.right),
          markBottom: Math.round(display.bottom - mark.bottom),
        };
      });
      expect(markers.mask.match(/linear-gradient/g)).toHaveLength(4);
      expect(markers.inside).toBe(true);
      expect(markers.horizontalGap).toBe(8);
      expect(markers.verticalGap).toBe(8);
      expect(markers.markRight).toBe(markers.markBottom);

      await page.keyboard.press(tabKey);
      await expect(explore).toBeFocused();
      await expect(explore).toHaveCSS('outline-style', 'none');
      await expect(explore.getByText('Explore', { exact: true })).toBeVisible();
      await expect.poll(() => explore.evaluate(link => getComputedStyle(link, '::before').backgroundColor))
        .not.toBe('rgba(0, 0, 0, 0)');
      await verifyPillSpacing();
      expect(await previewGlyph.evaluate(element => getComputedStyle(element, '::after').content)).toBe('none');

      await page.keyboard.press(tabKey);
      await expect(previous).toBeFocused();
      await expect(previous).toHaveAttribute('aria-disabled', 'true');
      await page.keyboard.press(tabKey);
      await expect(play).toBeFocused();
      await expect(play).toHaveCSS('outline-width', '2px');
    }

    await explore.hover();
    await verifyPillSpacing();
    await page.mouse.move(0, 0);
    await verifyFocusAndClearance();
    await page.setViewportSize({ width: 320, height: 740 });
    await verifyFocusAndClearance();
    await frameButton(page, 'Appearance').click();
    await page.getByRole('radiogroup', { name: 'Display style' }).getByRole('radio', { name: 'Text', exact: true }).check();
    await expect(stage(page)).toHaveClass(/nanodes-text/);
    await verifyFocusAndClearance();
    await page.setViewportSize({ width: 1280, height: 800 });
    await verifyFocusAndClearance();
  });

  test('malformed paths, unsupported text and grid overflow are isolated and recoverable', async ({ page }) => {
    await page.getByRole('combobox', { name: 'SVG preset' }).click();
    await page.getByRole('option', { name: 'Custom path' }).click();
    const path = page.getByLabel('SVG path', { exact: true });
    await path.fill('M 2 nope');
    await expect(path).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.playground-status')).toContainText('Last valid preview');
    await expect(frameButton(page, 'Play sequence')).toBeDisabled();
    await frameButton(page, 'Frame 2: ATLAS').click();
    await expect(glyph(page)).toHaveAccessibleName('Orbit: ATLAS. Next frame');
    const caption = page.getByLabel('Caption', { exact: true });
    await caption.fill('NEW');
    await expect(glyph(page)).toHaveAccessibleName('Orbit: NEW. Next frame');
    await caption.fill('🙃 @');
    await expect(caption).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#pg-text-error')).toContainText('Unsupported: 🙃 @');
    await expect(page.locator('#pg-text-hint')).toHaveCount(0);
    await caption.fill('A\n'.repeat(12) + 'A');
    await expect(page.getByText(/Frame needs \d+ rows/)).toBeVisible();
    await frameButton(page, 'Advanced').click();
    await page.getByRole('radio', { name: 'Auto', exact: true }).check();
    await expect(glyph(page)).toHaveAccessibleName(/Orbit: A A/);
    await frameButton(page, 'Frame 1: STUDIO').click();
    await path.fill('M2 2H22V22H2Z');
    await expect(frameButton(page, 'Play sequence')).toBeEnabled();
    const dimensions = await art(page).textContent();
    expect(dimensions.split('\n').length).toBeGreaterThan(20);
    expect(dimensions.split('\n').every(row => row.length === 52)).toBe(true);
  });

  test('CSS edits preserve the mount, while remounts preserve the frame and edited settings', async ({ page }) => {
    await frameButton(page, 'Frame 2: ATLAS').click();
    await stage(page).evaluate(element => { element.dataset.mountMarker = 'original'; });
    await page.getByRole('button', { name: 'Mint', exact: true }).click();
    await expect(art(page)).toHaveCSS('color', 'rgb(167, 222, 202)');
    // Shorthand hex normalizes on Enter, partial hex defers error until Enter, keeps danger border on focus, and reverts on blur (H3).
    const hexInput = page.getByRole('textbox', { name: 'Frame color hex' });
    await hexInput.fill('#12');
    await expect(hexInput).toHaveAttribute('aria-invalid', 'false');
    await hexInput.press('Enter');
    await expect(hexInput).toHaveAttribute('aria-invalid', 'true');
    await expect(hexInput.locator('..')).toHaveCSS('border-top-color', 'rgb(255, 172, 170)');
    await hexInput.fill('#abc');
    await hexInput.press('Enter');
    await expect(hexInput).toHaveValue('#aabbcc');
    await hexInput.fill('#99');
    await hexInput.blur();
    await expect(hexInput).toHaveValue('#aabbcc');
    await page.getByRole('button', { name: 'Mint', exact: true }).click();
    await expect(art(page)).toHaveCSS('color', 'rgb(167, 222, 202)');
    await frameButton(page, 'Appearance').click();
    await numeric(page, 'Glyph size', 11);
    await expect(art(page)).toHaveCSS('font-size', '11px');
    await numeric(page, 'Glow radius', 0);
    await expect(stage(page)).toHaveAttribute('data-mount-marker', 'original');
    await page.getByRole('radiogroup', { name: 'Display style' }).getByRole('radio', { name: 'Text', exact: true }).check();
    await expect(stage(page)).toHaveClass(/nanodes-text/);
    await expect(stage(page)).not.toHaveAttribute('data-mount-marker', 'original');
    await expect(counter(page)).toContainText('Frame 2 of 3');
    await expect(art(page)).toHaveCSS('color', 'rgb(167, 222, 202)');
    await frameButton(page, 'Advanced').click();
    await page.getByRole('switch', { name: 'Branding badge' }).uncheck();
    await expect(stage(page).getByRole('link')).toHaveCount(0);
    await page.keyboard.press('Control+z');
    await expect(stage(page).getByRole('link')).toHaveCount(1);
    await expect(stage(page)).toHaveCount(1);
    await numeric(page, 'SVG scale', 1.6);
    await expect(page.getByRole('slider', { name: 'SVG scale' })).toHaveValue('1.6');
    const scaleInput = page.getByRole('spinbutton', { name: 'SVG scale value' });
    await scaleInput.focus();
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('slider', { name: 'SVG scale' })).toHaveValue('1.7');
    await page.getByRole('button', { name: 'Reset SVG scale' }).click();
    await expect(page.getByRole('slider', { name: 'SVG scale' })).toHaveValue('1');
    // Switching SVG presets preserves a user-customized frame color (C5).
    await page.getByRole('combobox', { name: 'SVG preset' }).click();
    await page.getByRole('option', { name: 'Blocks' }).click();
    await expect(art(page)).toHaveCSS('color', 'rgb(167, 222, 202)');
    await page.getByRole('button', { name: 'Reset appearance defaults' }).click();
    await expect(stage(page)).toHaveClass(/nanodes-image/);
  });

  test('timed playback follows selection, suspends offscreen, pauses and finishes', async ({ page }) => {
    await frameButton(page, 'Animation').click();
    await numeric(page, 'Frame interval', 500);
    await numeric(page, 'Animation duration', 0);
    // Keep the whole stage onscreen when the transport is near the viewport edge.
    const editor = page.locator('.playground');
    const showStage = () => editor.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await showStage();
    await expect(glyph(page)).toBeInViewport();
    await frameButton(page, 'Play sequence').click();
    await page.mouse.move(0, 0);
    const surfaceBefore = await page.locator('.playground-main .glyph-surface').boundingBox();
    const dockBefore = await page.locator('.playground-dock').boundingBox();
    await glyph(page).hover();
    await expect(page.locator('.playground-status')).toContainText('Paused while inspecting preview.');
    const surfaceDuring = await page.locator('.playground-main .glyph-surface').boundingBox();
    const dockDuring = await page.locator('.playground-dock').boundingBox();
    expect(surfaceDuring.height).toBe(surfaceBefore.height);
    expect(dockDuring.y).toBe(dockBefore.y);
    await page.mouse.move(0, 0);
    await expect(frameButton(page, 'Frame 2: ATLAS')).toHaveAttribute('aria-pressed', 'true');
    await frameButton(page, 'Pause').click();
    await page.waitForTimeout(600);
    await expect(counter(page)).toContainText('Frame 2 of 3');
    await frameButton(page, 'Resume').click();
    await expect(frameButton(page, 'Replay')).toBeVisible();
    await expect(counter(page)).toContainText('Frame 3 of 3');
    await frameButton(page, 'Replay').click();
    // Keep the pointer outside the preview when scrolling it back into view.
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(glyph(page)).not.toBeInViewport();
    await page.waitForTimeout(1100);
    await expect(counter(page)).toContainText('Frame 1 of 3');
    await showStage();
    await expect(glyph(page)).toBeInViewport();
    await expect(counter(page)).toContainText('Frame 2 of 3');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const held = await counter(page).innerText();
    await page.waitForTimeout(1100);
    expect(await counter(page).innerText()).toBe(held);
    await frameButton(page, 'Frame 1: STUDIO').click();
    await expect(frameButton(page, 'Play sequence')).toBeDisabled();
    await expect(page.locator('#playground-motion-note')).toContainText('Reduced motion is on');
    const next = frameButton(page, 'Next frame');
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(counter(page)).toContainText('Frame 2 of 3');
    await page.keyboard.press('Enter');
    await expect(counter(page)).toContainText('Frame 3 of 3');
    await expect(next).toBeDisabled();
    await expect(next).toBeFocused();
  });

  test('the canvas dock, spacing, and focus styles work across editor widths', async ({ page, browserName }) => {
    for (const width of [320, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const dimensions = await page.locator('.playground-layout').evaluate(element => {
        const strip = element.querySelector('.playground-timeline ol');
        const items = strip.children;
        const gaps = [];
        for (let index = 1; index < items.length; index++) {
          gaps.push(Math.round(items[index].getBoundingClientRect().left - items[index - 1].getBoundingClientRect().right));
        }
        const addRect = element.querySelector('button[aria-label="Add frame"]').getBoundingClientRect();
        const toolbarRect = element.querySelector('.playground-toolbar').getBoundingClientRect();
        const stage = element.querySelector('.playground-main').getBoundingClientRect();
        const dock = element.querySelector('.playground-dock').getBoundingClientRect();
        const modeLabels = element.querySelectorAll('.ui-segments[data-with-icons] label');
        return {
          right: element.getBoundingClientRect().right,
          width: window.innerWidth,
          panel: element.querySelector('.playground-form').getBoundingClientRect().x,
          stage: stage.x,
          dockInset: Math.round(stage.bottom - dock.bottom),
          modeFits: Array.from(modeLabels).every(label => label.scrollWidth <= label.clientWidth),
          addInsideToolbar: addRect.right <= toolbarRect.right && addRect.left >= toolbarRect.left,
          addGap: Math.round(addRect.left - strip.getBoundingClientRect().right),
          gaps,
        };
      });
      expect(dimensions.right).toBeLessThanOrEqual(dimensions.width);
      if (width <= 860) expect(dimensions.panel).toBe(dimensions.stage);
      else expect(dimensions.panel).toBeGreaterThan(dimensions.stage);
      expect(dimensions.dockInset).toBeGreaterThanOrEqual(8);
      expect(dimensions.modeFits).toBe(true);
      expect(dimensions.addInsideToolbar).toBe(true);
      expect(dimensions.addGap).toBe(8);
      expect(dimensions.gaps).toEqual([8, 8]);
      await expect(page.getByLabel('SVG preset')).toHaveCSS('height', '32px');
      const dock = page.getByRole('group', { name: 'Playback controls' });
      const play = dock.getByRole('button', { name: 'Play sequence' });
      await expect(play).toHaveCSS('height', '28px');
      await expect(play).toHaveCSS('width', '28px');
    }
    const dock = page.getByRole('group', { name: 'Playback controls' });
    await expect(dock.getByRole('button')).toHaveCount(3);
    await expect(dock).not.toContainText(/Frame \d+ of \d+/);
    await expect(counter(page)).toHaveCSS('width', '1px');

    const frame = frameButton(page, 'Frame 2: ATLAS');
    await frame.click();
    await expect(frame).toHaveAttribute('aria-pressed', 'true');
    await expect(frame.locator('..')).toHaveCSS('outline-style', 'none');
    await frameButton(page, 'Play sequence').focus();
    // macOS WebKit's default keyboard mode visits all controls with Option-Tab.
    await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
    await expect(frameButton(page, 'Next frame')).toBeFocused();
    await expect(frameButton(page, 'Next frame')).toHaveCSS('outline-style', 'solid');
    await expect(frameButton(page, 'Next frame')).toHaveCSS('outline-width', '2px');

    const advanced = frameButton(page, 'Advanced');
    await advanced.click();
    const widthField = page.getByRole('spinbutton', { name: 'Grid width value' }).locator('..');
    const headerGap = await widthField.evaluate(field => {
      const heading = field.closest('.ui-section').querySelector('h3');
      return field.getBoundingClientRect().top - heading.getBoundingClientRect().bottom;
    });
    expect(Math.round(headerGap)).toBe(8);
    const label = page.getByRole('textbox', { name: 'Accessible label', exact: true });
    await label.click();
    await expect(label).toBeFocused();
    await expect(label).toHaveCSS('border-top-color', 'rgb(152, 183, 228)');
    await expect(label).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
  });

  test('autoplay waits for the new starter and honors document visibility and explicit pause', async ({ page }) => {
    await frameButton(page, 'Animation').click();
    await numeric(page, 'Frame interval', 500);
    await frameButton(page, 'Advanced').click();
    await page.getByRole('switch', { name: 'Autoplay', exact: true }).check();
    await expect(frameButton(page, 'Pause')).toBeVisible();
    await frameButton(page, 'Starter examples').click();
    await page.getByRole('menuitemradio', { name: /Portfolio headline/ }).click();
    await expect(glyph(page)).toHaveAccessibleName('DESIGNER. Next frame');
    await expect(frameButton(page, 'Pause')).toBeVisible();
    // Headless engines do not consistently background a tab when a second one opens.
    async function visibility(hidden) {
      await page.evaluate(value => {
        Object.defineProperty(document, 'hidden', { configurable: true, value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    }
    await visibility(true);
    await page.waitForTimeout(650);
    await expect(counter(page)).toContainText('Frame 1 of 3');
    await visibility(false);
    await expect(counter(page)).toContainText('Frame 2 of 3');
    await frameButton(page, 'Pause').click();
    await visibility(true);
    await visibility(false);
    await page.waitForTimeout(650);
    await expect(counter(page)).toContainText('Frame 2 of 3');
    await expect(frameButton(page, 'Resume')).toBeVisible();
  });

  test('alignment, spacing, wrapping and labels update the prepared artwork', async ({ page }) => {
    await page.getByRole('radiogroup', { name: 'Mode', exact: true }).getByRole('radio', { name: 'Text', exact: true }).check();
    await page.getByRole('textbox', { name: 'Text', exact: true }).fill('A\nB');
    const alignment = page.getByRole('radiogroup', { name: 'Text alignment' });
    await alignment.getByRole('radio', { name: 'Right' }).check();
    await expect.poll(async () => (await art(page).innerText()).split('\n').find(row => row.includes('█'))?.indexOf('█')).toBe(49);
    const advanced = frameButton(page, 'Advanced');
    await expect(advanced).toHaveAttribute('aria-expanded', 'false');
    await advanced.press('Enter');
    await expect(advanced).toHaveAttribute('aria-expanded', 'true');
    const advancedFields = section(page, 'Advanced');
    await expect(advancedFields.getByRole('switch', { name: 'Autoplay', exact: true })).toBeVisible();
    await expect(advancedFields.getByRole('switch', { name: 'Branding badge' })).toBeVisible();
    await expect(advancedFields.getByRole('slider', { name: 'Node gap' })).toBeHidden();
    await numeric(page, 'Grid width', 12);
    await numeric(page, 'Letter spacing', 2);
    await numeric(page, 'Line gap', 2);
    await page.getByLabel('Accessible label', { exact: true }).fill('Two letters');
    await expect(glyph(page)).toHaveAccessibleName('Two letters. Next frame');
    const rows = (await art(page).innerText()).split('\n');
    expect(rows.every(row => row.length === 12)).toBe(true);
    expect(rows.find(row => row.includes('█')).indexOf('█')).toBe(9);
    await page.getByRole('switch', { name: 'Wrap text' }).uncheck();
    await page.getByRole('textbox', { name: 'Text', exact: true }).fill('TOO WIDE');
    await expect(page.getByText(/Glyph text frame too wide/)).toBeVisible();
    await page.getByRole('switch', { name: 'Wrap text' }).check();
    await expect(page.getByText(/Glyph text frame too wide/)).toBeHidden();
  });

  test('dropdowns keep a four-pixel gap between adjacent options', async ({ page }) => {
    for (const name of ['Add frame', 'Starter examples', 'SVG preset']) {
      const preset = name === 'SVG preset';
      const trigger = page.getByRole(preset ? 'combobox' : 'button', { name, exact: true });
      await expect(trigger).toHaveCSS('box-shadow', 'none');
      await trigger.click();
      const rows = page.getByRole(preset ? 'option' : name === 'Add frame' ? 'menuitem' : 'menuitemradio');
      await expect(rows.first()).toBeVisible();
      const menuShadow = await rows.first().evaluate(row => getComputedStyle(row.closest('.ui-menu')).boxShadow);
      expect(menuShadow).not.toContain('inset');
      await expect.poll(() => rows.evaluateAll(elements => {
        const bounds = elements.map(element => element.getBoundingClientRect());
        return bounds.length > 1 && bounds.slice(1).every((box, index) =>
          Math.abs(box.top - bounds[index].bottom - 4) < 0.5);
      })).toBe(true);
      await page.keyboard.press('Escape');
      await expect(rows.first()).toBeHidden();
    }

    const starters = frameButton(page, 'Starter examples');
    await starters.press('Enter');
    await expect(page.getByRole('menuitemradio', { name: /Project switcher/ })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    const previous = page.getByRole('menuitemradio', { name: /From code to cloud/ });
    await expect(previous).toBeFocused();
    await expect(previous).toHaveCSS('outline-width', '2px');
    await page.keyboard.press('Escape');
    await expect(starters).toBeFocused();
  });
