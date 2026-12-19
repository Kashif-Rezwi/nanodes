import { readFile } from 'node:fs/promises';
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

test('external links open new tabs and internal links stay on the page', async ({ page, context }) => {
  await context.route('https://**/*', route => route.fulfill({ body: 'External destination' }));
  const links = page.locator('a[href^="https://"]');
  expect(await links.count()).toBeGreaterThan(0);
  const originalUrl = page.url();

  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /\bnoopener\b/);
    await expect(link).toHaveAttribute('rel', /\bnoreferrer\b/);
    await expect(link).toHaveAttribute('aria-description', 'Opens in a new tab');
    const href = await link.getAttribute('href');
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      link.evaluate(anchor => anchor.click()),
    ]);
    await expect(popup).toHaveURL(href);
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    await popup.close();
    await expect(page).toHaveURL(originalUrl);
  }

  for (const link of await page.locator('a[href^="#"]').all()) {
    await expect(link).not.toHaveAttribute('target', '_blank');
  }
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Playground' }).click();
  await expect(page).toHaveURL(/#playground$/);
  expect(context.pages()).toHaveLength(1);
});

const galleryCases = [
  { title: 'Portfolio hero', mockup: 'Portfolio homepage example', context: 'Kashif Rezwi',
    frame: 'TYPESCRIPT', count: 5, autoplay: true, loop: true, transition: 'shimmer' },
  { title: 'GitHub README banner', mockup: 'GitHub README example', context: 'README.md',
    frame: 'Saturn with rings and stars', count: 1, autoplay: false, loop: false, transition: 'none' },
];

for (const width of [1280, 320]) {
  test.describe(`gallery at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });

    for (const preset of galleryCases) {
      test(`gallery loads ${preset.title} and its settings`, async ({ page }) => {
        await captureCopy(page);
        const gallery = page.getByRole('region', { name: 'See what glyphs can do.' });
        await expect(gallery.getByRole('region')).toHaveCount(2);
        const section = gallery.getByRole('region', { name: preset.title, exact: true });
        const card = section.getByRole('button', { name: `Open in playground — ${preset.title}` });
        const mockup = section.getByRole('group', { name: preset.mockup, exact: true });
        const preview = preset.count > 1
          ? mockup.getByRole('group', { name: 'Portfolio tech stack preview' })
          : mockup.getByRole('img', { name: /Saturn’s rings and surrounding stars/ });
        await expect(mockup.getByText(preset.context, { exact: true })).toBeVisible();
        const heading = section.getByRole('heading', { name: preset.title });
        const [copyBox, previewBox, galleryHeadingBox, heroBox] = await Promise.all([
          heading.boundingBox(),
          mockup.boundingBox(),
          gallery.getByRole('heading', { name: 'See what glyphs can do.' }).boundingBox(),
          page.getByRole('region', { name: 'Small glyphs. Big personality.' }).boundingBox(),
        ]);
        expect(copyBox).not.toBeNull();
        expect(previewBox).not.toBeNull();
        expect(Math.abs(galleryHeadingBox.x - heroBox.x)).toBeLessThanOrEqual(1);
        if (width === 320) {
          expect(copyBox.width).toBeCloseTo(previewBox.width, 0);
          expect(copyBox.x).toBe(previewBox.x);
          expect(copyBox.y).toBeLessThan(previewBox.y);
        } else {
          expect(previewBox.width).toBeGreaterThan(copyBox.width);
          if (preset.count > 1) {
            expect(copyBox.x).toBeLessThan(previewBox.x);
          } else {
            expect(previewBox.x).toBeLessThan(copyBox.x);
          }
        }
        const artBox = await (preset.count > 1 ? preview.locator('.nanodes-glyph') : preview).boundingBox();
        if (width === 1280) expect(previewBox.width).toBeGreaterThan(600);
        expect(artBox.width).toBeGreaterThan(previewBox.width * (preset.count > 1 ? 0.45 : 0.85));
        if (preset.count === 1) expect(artBox.width / artBox.height).toBeCloseTo(1280 / 704, 1);
        await expect(mockup.getByText(preset.count > 1 ? 'Full Stack Developer' : 'Saturn Atlas', { exact: true })).toBeVisible();
        if (preset.count > 1) {
          const name = mockup.getByText('Kashif Rezwi', { exact: true });
          const description = mockup.getByText(/Building scalable SaaS/);
          const nameBox = await name.boundingBox();
          if (width === 320) {
            const centerX = box => box.x + box.width / 2;
            expect(nameBox.y).toBeGreaterThan(artBox.y + artBox.height);
            expect((await description.boundingBox()).y).toBeGreaterThan(nameBox.y + nameBox.height);
            expect(Math.abs(centerX(artBox) - centerX(previewBox))).toBeLessThanOrEqual(1);
            await expect(name).toHaveCSS('text-align', 'center');
            await expect(description).toHaveCSS('text-align', 'center');
          } else {
            expect(nameBox.x + nameBox.width).toBeLessThan(artBox.x);
          }
        }
        if (preset.count === 1) {
          const btnBox = await card.boundingBox();
          if (width === 320) {
            expect(Math.abs(btnBox.x - copyBox.x)).toBeLessThanOrEqual(1);
          } else {
            expect(Math.abs((btnBox.x + btnBox.width) - (copyBox.x + copyBox.width))).toBeLessThanOrEqual(1);
          }
        }
        const surface = mockup.locator('.glyph-dot-surface');
        await expect(surface).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        expect(await surface.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('radial-gradient');
        if (preset.count === 1) {
          await expect(preview).toHaveAttribute('loading', 'eager');
          await expect.poll(() => preview.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
        }
        await preview.scrollIntoViewIfNeeded();
        if (preset.count > 1) {
          await expect(preview).toHaveClass(/glyph-renderer/);
          await expect(preview.locator('.nanodes-glyph')).toHaveAccessibleName('TypeScript. Show next item');
        }
        await card.press('Enter');
        await expect(page.getByRole('heading', { name: 'Compose and preview live.' })).toBeFocused();
        await expect(frameButton(page, `Frame 1: ${preset.frame}`)).toHaveAttribute('aria-pressed', 'true');
        await expect(counter(page)).toHaveText(`Frame 1 of ${preset.count}`);
        const copy = frameButton(page, `Copy code · ${preset.count} ${preset.count === 1 ? 'frame' : 'frames'}`);
        await expect(copy).toBeEnabled();
        if (preset.count > 1) {
          expect(await art(page).textContent()).toBe(await preview.locator('.nanodes-art').textContent());
        }
        await copy.press('Enter');
        const code = await page.evaluate(() => window.copied);
        const settings = JSON.parse(code.match(/const settings = (\{[\s\S]+?\n\});/)[1]);
        expect(settings).toMatchObject({
          autoplay: preset.autoplay, loop: preset.loop, transition: preset.transition, advanceOnClick: preset.count > 1,
        });
        if (preset.count === 1) {
          await expect(glyph(page)).toHaveAttribute('role', 'img');
          const png = await downloadPng(page, 1);
          expect(png.subarray(1, 4).toString()).toBe('PNG');
        } else {
          await glyph(page).press('Enter');
          await expect(counter(page)).toHaveText(`Frame 2 of ${preset.count}`);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      });
    }
  });
}

for (const [width, stacked] of [[1024, false], [881, false], [880, true], [768, true]]) {
  test.describe(`gallery layout at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });

    test('alternates sides or stacks copy above a wide preview', async ({ page }) => {
      const gallery = page.getByRole('region', { name: 'See what glyphs can do.' });
      for (const [title, mockup, first] of [['Portfolio hero', 'Portfolio homepage example', false], ['GitHub README banner', 'GitHub README example', true]]) {
        const section = gallery.getByRole('region', { name: title, exact: true });
        const [copy, preview] = await Promise.all([
          section.getByRole('heading', { name: title }).boundingBox(),
          section.getByRole('group', { name: mockup, exact: true }).boundingBox(),
        ]);
        if (stacked) {
          expect(copy.y).toBeLessThan(preview.y);
          expect(preview.width).toBeGreaterThan(Math.min(width - 100, 560));
          expect(copy.width).toBeCloseTo(preview.width, 0);
        } else {
          expect(preview.y).toBeLessThan(copy.y + copy.height);
          expect(preview.x < copy.x).toBe(first);
          expect(preview.width).toBeGreaterThan(copy.width);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  });
}

for (const width of [1280, 320]) {
  test(`gallery cancellation preserves frame and settings edits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const readmeButton = frameButton(page, 'Open in playground — GitHub README banner');
    const modal = page.getByRole('dialog', { name: 'Replace sequence' });
    const editorHeading = page.getByRole('heading', { name: 'Compose and preview live.' });
    await frameButton(page, 'Frame 2: ATLAS').click();
    await frameButton(page, 'Animation').click();
    const loop = page.getByRole('switch', { name: 'Loop', exact: true });
    await loop.uncheck(); // Settings-only edit still requires confirmation.
    await readmeButton.click();
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: 'Cancel' }).press('Enter');
    await expect(readmeButton).toBeFocused();
    await expect(loop).not.toBeChecked();
    await expect(counter(page)).toHaveText('Frame 2 of 3');

    const caption = page.getByRole('textbox', { name: 'Caption', exact: true });
    await loop.check();
    await caption.fill('CUSTOM ATLAS');
    await readmeButton.click();
    await modal.press('Escape');
    await expect(readmeButton).toBeFocused();
    await expect(caption).toHaveValue('CUSTOM ATLAS');
    await expect(counter(page)).toHaveText('Frame 2 of 3');

    await readmeButton.click();
    await modal.getByRole('button', { name: 'Replace sequence', exact: true }).press('Enter');
    await expect(editorHeading).toBeFocused();
    await expect(frameButton(page, 'Frame 1: Saturn with rings and stars')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('combobox', { name: 'Transition' })).toHaveValue('None');
    await expect(loop).not.toBeChecked();
    await frameButton(page, 'Undo').press('Enter');
    await expect(caption).toHaveValue('CUSTOM ATLAS');
    await expect(loop).toBeChecked();
    await expect(counter(page)).toHaveText('Frame 2 of 3');
    await frameButton(page, 'Redo').press('Enter');
    await expect(frameButton(page, 'Frame 1: Saturn with rings and stars')).toHaveAttribute('aria-pressed', 'true');
    // Switching back to an animated starter restores default playback & transition settings.
    await frameButton(page, 'Starter examples').click();
    await page.getByRole('menuitemradio', { name: /Project switcher/ }).click();
    await expect(frameButton(page, 'Frame 1: STUDIO')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('combobox', { name: 'Transition' })).toHaveValue('Shimmer');
    await expect(loop).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('ordinary starter switches discard the gallery baseline and retain deliberate settings', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await frameButton(page, 'Open in playground — GitHub README banner').click();
  await expect(frameButton(page, 'Frame 1: Saturn with rings and stars')).toBeVisible();
  await frameButton(page, 'Advanced').click();
  const autoplay = page.getByRole('switch', { name: 'Autoplay', exact: true });
  await autoplay.check();
  await frameButton(page, 'Starter examples').click();
  await page.getByRole('menuitemradio', { name: /Project switcher/ }).click();
  await expect(frameButton(page, 'Frame 1: STUDIO')).toBeVisible();
  await expect(autoplay).toBeChecked();
  await autoplay.uncheck();
  await frameButton(page, 'Starter examples').click();
  await page.getByRole('menuitemradio', { name: /Portfolio headline/ }).click();
  await expect(frameButton(page, 'Frame 1: DESIGNER')).toBeVisible();
  await expect(autoplay).not.toBeChecked();
  await frameButton(page, 'Animation').click();
  await expect(page.getByRole('switch', { name: 'Loop', exact: true })).not.toBeChecked();
  await expect(page.getByRole('combobox', { name: 'Transition', exact: true })).toHaveValue('None');
});

test('the mobile Portfolio example reserves its glyph area before hydration', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let release;
  const deferred = new Promise(resolve => { release = resolve; });
  await page.route('**/_next/static/**/*.js', async route => {
    await deferred;
    await route.continue();
  });
  const portfolio = page.getByRole('group', { name: 'Portfolio homepage example' });
  try {
    await page.goto('/', { waitUntil: 'commit' });
    await portfolio.waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[aria-label="Portfolio homepage example"]')).containerType === 'inline-size');
    await page.evaluate(() => Promise.all([...document.fonts].map(font => font.load())));
    const motionNote = page.locator('#hero-motion-note');
    await expect(motionNote).toHaveCount(1);
    await expect(motionNote).toBeHidden();
    expect(await motionNote.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThan(0);
    await expect(page.getByRole('group', { name: 'Hero specimen controls' })).toHaveCount(0);
    const before = await portfolio.boundingBox();
    const editor = page.locator('#playground');
    const editorBefore = await editor.boundingBox();
    release();
    await portfolio.getByRole('button', { name: 'TypeScript. Show next item' }).waitFor();
    await page.getByRole('group', { name: 'Hero specimen controls' }).waitFor();
    await expect(motionNote).toBeVisible();
    expect(Math.abs((await portfolio.boundingBox()).height - before.height)).toBeLessThanOrEqual(1);
    expect(Math.abs((await editor.boundingBox()).y - editorBefore.y)).toBeLessThanOrEqual(1);
  } finally {
    release();
  }
});

test('gallery portfolio cycles through the tech stack and opens the same frames', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const preview = page.getByRole('group', { name: 'Portfolio tech stack preview' });
  await preview.scrollIntoViewIfNeeded();
  const tech = preview.locator('.nanodes-glyph');
  await expect(tech).toHaveAccessibleName('TypeScript. Show next item');
  await expect(preview).toContainText('01 / 05');
  await expect(tech).toHaveAccessibleName('JavaScript. Show next item', { timeout: 6500 });
  await expect(preview).toContainText('02 / 05');
  await expect(preview.getByRole('button')).toHaveCount(2);
  const pauseTech = preview.getByRole('button', { name: 'Pause tech stack' });
  await pauseTech.click();
  await expect(preview.getByRole('button', { name: 'Play tech stack' })).toBeVisible();
  await page.waitForTimeout(4000);
  await expect(tech).toHaveAccessibleName('JavaScript. Show next item');
  await preview.getByRole('button', { name: 'Play tech stack' }).click();
  await expect(pauseTech).toBeVisible();
  // Hover holds playback; moving away resumes.
  await tech.hover();
  await page.waitForTimeout(4000);
  await expect(tech).toHaveAccessibleName('JavaScript. Show next item');
  await page.mouse.move(0, 0);
  await expect(tech).toHaveAccessibleName('React. Show next item', { timeout: 6500 });
  await expect(preview).toContainText('03 / 05');
  await tech.press('Enter');
  await expect(tech).toHaveAccessibleName('Node.js. Show next item');
  await expect(preview).toContainText('04 / 05');
  await tech.press('Enter');
  await expect(tech).toHaveAccessibleName('MongoDB. Show next item');
  await expect(preview).toContainText('05 / 05');
  await expect(tech).toHaveCSS('outline-style', 'none');
  await frameButton(page, 'Open in playground — Portfolio hero').press('Enter');
  await expect(counter(page)).toHaveText('Frame 1 of 5');
  await expect(glyph(page)).toHaveAccessibleName('TypeScript. Next frame');
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await expect(counter(page)).toHaveText('Frame 2 of 5', { timeout: 6500 });
});

test.describe('gallery touch input', () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 667 } });

  test('Saturn asset failure preserves the current design and a tap can retry', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const card = frameButton(page, 'Open in playground — GitHub README banner');
    await page.route('**/starters/saturn.png', route => route.fulfill({ status: 404 }));
    await card.tap();
    await expect(page.locator('.pg-export-notice')).toContainText('The README banner could not load.');
    await expect(frameButton(page, 'Frame 1: STUDIO')).toHaveAttribute('aria-pressed', 'true');
    await expect(frameButton(page, 'Copy code · 3 frames')).toBeEnabled();
    await page.unroute('**/starters/saturn.png');
    await card.tap();
    await expect(frameButton(page, 'Frame 1: Saturn with rings and stars')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { name: 'Compose and preview live.' })).toBeFocused();
  });
});

test('landing navigation, skip link and hero dock support keyboard and reduced motion', async ({ page, browserName }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await page.setViewportSize({ width: 601, height: 800 });
  await expect(nav.getByRole('link', { name: 'Examples' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'How it works' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'npm' })).toBeVisible();
  await page.setViewportSize({ width: 600, height: 800 });
  await expect(nav.getByRole('link', { name: 'Examples' })).toBeHidden();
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
  await expect(hero.locator('.nanodes-branding')).toHaveCount(0);
  await expect(dock.getByRole('button', { name: 'Play specimen' })).toBeDisabled();
  await expect(hero.locator('#hero-motion-note')).toContainText('Reduced motion is on');
  const first = hero.getByRole('button', { name: 'CREATE. Show next item' });
  const second = hero.getByRole('button', { name: 'EXPLORE. Show next item' });
  await first.press('Space');
  await expect(second).toBeVisible();
  await dock.getByRole('button', { name: 'Previous specimen' }).click();
  await expect(first).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(hero.locator('#hero-motion-note')).toBeHidden();
  await expect(dock.getByRole('button', { name: 'Play specimen' })).toBeEnabled();
});

test('landing rhythm, interactive How it works lab, install tabs, and closing glyph work cleanly', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await captureCopy(page);

  // Full-viewport stages with open vertical breathing gaps and no horizontal overflow.
  const rhythm = await page.evaluate(() => {
    const pick = sel => document.querySelector(sel)?.getBoundingClientRect();
    const intro = pick('.intro-screen');
    const bands = [...document.querySelectorAll('#examples > div')].map(el => el.getBoundingClientRect());
    const pg = pick('#playground');
    const how = pick('#how-it-works');
    const closing = pick('.closing-screen');
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      heights: [bands[0].height, bands[1].height, pg.height, how.height, closing.height].map(Math.round),
      gaps: [
        bands[0].top - intro.bottom,
        bands[1].top - bands[0].bottom,
        pg.top - bands[1].bottom,
        how.top - pg.bottom,
        closing.top - how.bottom,
      ].map(Math.round),
    };
  });
  expect(rhythm.overflow).toBe(0);
  for (const h of rhythm.heights) expect(h).toBeGreaterThanOrEqual(898);
  for (const g of rhythm.gaps) expect(g).toBeGreaterThanOrEqual(60);

  // Both navbar and footer brands use real Nanodes mountDisplay instances (no autoplay).
  await expect(page.locator('.brand .nanodes-display.nanodes-text')).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'kashif-rezwi.github.io' })).toHaveAttribute(
    'href',
    'https://kashif-rezwi.github.io/',
  );

  // Interactive How it works lab: transition pills morph live glyph and update hello.js + Copy.
  const how = page.getByRole('region', { name: 'From content to motion.' });
  const liveGlyph = how.locator('.nanodes-glyph');
  await expect(liveGlyph).toHaveAccessibleName('Hello. Show next item');
  const liveArtStyle = await how.locator('.nanodes-text-art').evaluate(el => {
    const cs = getComputedStyle(el);
    return { padding: cs.padding, fontSize: cs.fontSize, displayMarginTop: getComputedStyle(el.closest('.nanodes-text')).marginTop };
  });
  expect(liveArtStyle).toEqual({ padding: '0px', fontSize: '14px', displayMarginTop: '0px' });
  const modes = how.getByRole('group', { name: 'Transition mode' });
  await expect(modes).toHaveClass(/\bui-segments\b/);
  await expect(modes).toHaveCSS('--selected', '0');
  await modes.getByRole('button', { name: 'Dither', exact: true }).click();
  await expect(modes.getByRole('button', { name: 'Dither', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(modes).toHaveCSS('--selected', '2');
  expect(
    await modes.evaluate(el => getComputedStyle(el, '::before').transitionProperty),
  ).toContain('transform');
  await expect(liveGlyph).toHaveAccessibleName('World. Show next item');
  await expect(how.locator('pre[aria-label="JavaScript usage example"]')).toContainText("transition: 'dither'");
  await how.getByRole('button', { name: 'Copy JavaScript usage example' }).click();
  expect(await page.evaluate(() => window.copied)).toContain("transition: 'dither'");
  await expect(how.locator('.copy-button')).toHaveAttribute('data-status', 'copied');
  await modes.getByRole('button', { name: 'Scatter', exact: true }).click();
  await expect(how.locator('.copy-button')).toHaveAttribute('data-status', 'idle');
  await how.getByRole('button', { name: 'Copy JavaScript usage example' }).click();
  expect(await page.evaluate(() => window.copied)).toContain("transition: 'scatter'");
  const step1 = how.getByRole('button', { name: /Prepare your frames/ });
  await step1.focus();
  await expect(how.locator('.code-line-active')).toHaveCount(4);
  await step1.click();
  await expect(how.locator('.code-line-active')).toHaveCount(4);
  await how.getByRole('button', { name: /Make it move/ }).click();
  await expect(how.locator('.code-line-active')).toHaveCount(1);

  // Install tabs switch package manager commands with the same sliding segmented indicator.
  const closing = page.locator('.closing-screen');
  const mgrs = closing.getByRole('group', { name: 'Package manager' });
  await expect(mgrs).toHaveClass(/\bui-segments\b/);
  await expect(mgrs).toHaveCSS('--selected', '0');
  expect(
    await mgrs.evaluate(el => getComputedStyle(el, '::before').transitionProperty),
  ).toContain('transform');
  await expect(closing.locator('pre[aria-label="Setup commands"]')).toContainText('npm install nanodes');
  await mgrs.getByRole('button', { name: 'pnpm', exact: true }).click();
  await expect(mgrs).toHaveCSS('--selected', '1');
  await expect(closing.locator('pre[aria-label="Setup commands"]')).toContainText('pnpm add nanodes');
  await mgrs.getByRole('button', { name: 'bun', exact: true }).click();
  await expect(mgrs).toHaveCSS('--selected', '3');
  await expect(closing.locator('pre[aria-label="Setup commands"]')).toContainText('bun add nanodes');

  // CopyButton preserves fixed width across idle -> copied so adjacent tabs never shift.
  const installCopy = closing.getByRole('button', { name: 'Copy Setup commands' });
  const beforeCopy = await Promise.all([installCopy.boundingBox(), mgrs.boundingBox()]);
  await installCopy.click();
  await expect(closing.locator('.copy-button')).toHaveAttribute('data-status', 'copied');
  const afterCopy = await Promise.all([closing.locator('.copy-button').boundingBox(), mgrs.boundingBox()]);
  expect(Math.round(afterCopy[0].width)).toBe(Math.round(beforeCopy[0].width));
  expect(Math.round(afterCopy[1].x)).toBe(Math.round(beforeCopy[1].x));
  await mgrs.getByRole('button', { name: 'pnpm', exact: true }).click();
  await expect(installCopy).toHaveAttribute('data-status', 'idle');
  await installCopy.click();
  expect(await page.evaluate(() => window.copied)).toBe('pnpm add nanodes');

  // Closing glyph morphs on click / keyboard.
  const signoff = closing.locator('.closing-glyph-host .nanodes-glyph');
  await expect(signoff).toHaveAccessibleName('READY. Show next item');
  await signoff.press('Enter');
  await expect(signoff).toHaveAccessibleName('SHIP IT. Show next item');
  await signoff.click();
  await expect(signoff).toHaveAccessibleName('NANODES. Show next item');

  // Capped height on tall monitors and released height on mobile.
  await page.setViewportSize({ width: 1440, height: 1080 });
  expect(await page.locator('#how-it-works').evaluate(el => Math.round(el.getBoundingClientRect().height))).toBeLessThanOrEqual(965);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('hero and editor autoplay and continue on pointer leave after advancing a glyph', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.goto('/');
  const hero = page.locator('.hero-specimen');
  const heroGlyph = hero.locator('.nanodes-glyph');
  await expect(hero.getByRole('button', { name: 'Pause specimen' })).toBeVisible();
  await heroGlyph.click();
  await page.clock.runFor(6400);
  await expect(heroGlyph).toHaveAccessibleName('EXPLORE. Show next item');
  await page.mouse.move(0, 0);
  await page.clock.runFor(3200);
  await expect(heroGlyph).toHaveAccessibleName('NANODES. Show next item');
  await page.clock.runFor(3200);
  await expect(heroGlyph).toHaveAccessibleName('CREATE. Show next item');

  await page.locator('#playground').evaluate(element => element.scrollIntoView({ behavior: 'instant' }));
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await glyph(page).click();
  await page.clock.runFor(6800);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  const playingTab = page.locator('.playground-timeline [data-playing]');
  await expect(playingTab.getByRole('button', { name: 'Frame 2: ATLAS', exact: true })).toBeVisible();
  expect(await playingTab.evaluate(tab => getComputedStyle(tab, '::after').content)).toBe('none');
  await page.mouse.move(0, 0);
  await page.clock.runFor(3400);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await page.clock.runFor(3400);
  await expect(counter(page)).toContainText('Frame 1 of 3');
});

test('hover holds a replacement display and leaving its host resumes playback', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frameButton(page, 'Animation').click();
  await glyph(page).hover();
  await expect(page.locator('.playground-status')).toContainText('Paused while inspecting preview.');

  // Change a mount setting with the keyboard while the pointer stays over the old glyph.
  await stage(page).evaluate(element => { element.dataset.mountMarker = 'original'; });
  const duration = page.getByRole('slider', { name: 'Animation duration', exact: true });
  await duration.focus();
  await duration.press('ArrowRight');
  await page.clock.runFor(100);
  await expect(stage(page)).not.toHaveAttribute('data-mount-marker', 'original');
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(page.locator('.playground-status')).toContainText('Paused while inspecting preview.');
  await page.mouse.move(0, 0);
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
});

test('single-step controls resume without losing focus, while drags and menus hold selection', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  // Recreate the editor's timers under the paused clock, even when the URL hash is unchanged.
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(glyph(page)).toBeInViewport();

  const scale = page.getByRole('slider', { name: 'SVG scale' });
  await scale.focus();
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await expect(scale).toBeFocused();

  await scale.scrollIntoViewIfNeeded();
  const bounds = await scale.boundingBox();
  await page.mouse.move(bounds.x + bounds.width * 0.7, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await page.mouse.up();
  await scale.focus();
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(scale).toBeFocused();

  const preset = page.getByRole('combobox', { name: 'SVG preset' });
  await preset.click();
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await page.getByRole('option', { name: 'Orbit', exact: true }).click();
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 1 of 3');

  const readout = page.getByRole('spinbutton', { name: 'SVG scale value' });
  await readout.press('ArrowUp');
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
});

test('a quick control press invalidates the previous interval before the release paint', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3200);
  await expect(counter(page)).toContainText('Frame 1 of 3');

  // Complete a press just before the interval elapses, while its release paint is pending.
  await frameButton(page, 'Copy code · 3 frames').evaluate(element => {
    const requestFrame = window.requestAnimationFrame;
    const pending = [];
    window.requestAnimationFrame = callback => { pending.push(callback); return -1; };
    try {
      element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1 }));
      element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1 }));
    } finally {
      window.requestAnimationFrame = requestFrame;
    }
    window.releaseInteractionPaint = () => pending.forEach(callback => callback(performance.now()));
  });
  await page.clock.runFor(300);
  await expect(counter(page)).toContainText('Frame 1 of 3');

  await page.evaluate(() => window.releaseInteractionPaint());
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3000);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await page.clock.runFor(500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
});

test('missed shortcut key releases do not keep playback held after editing', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const status = page.locator('.playground-status');
  const caption = page.getByRole('textbox', { name: 'Caption', exact: true });
  await caption.focus();
  // Simulate a native shortcut that delivers the modifier release but omits the other keyup.
  await caption.evaluate(element => {
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Meta', code: 'MetaLeft', metaKey: true, bubbles: true }));
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', metaKey: true, bubbles: true }));
    element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Meta', code: 'MetaLeft', bubbles: true }));
  });
  await page.clock.runFor(6900);
  await expect(status).toContainText('Paused while using controls.');
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await caption.press('Control+Enter');
  await page.clock.runFor(150);
  await expect(status).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');

  const scale = page.getByRole('slider', { name: 'SVG scale', exact: true });
  await scale.focus();
  await scale.dispatchEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight' });
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  // A modifier released after the activation started must also recover a missing release.
  await scale.dispatchEvent('keyup', { key: 'Meta', code: 'MetaLeft' });
  await page.clock.runFor(150);
  await expect(status).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
});

test('automatic frame changes restore the active swatch keyboard stop', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frameButton(page, 'Frame 2: ATLAS').click();
  await frameButton(page, 'Lilac').click();
  await frameButton(page, 'Frame 1: STUDIO').click();
  await frameButton(page, 'Phosphor').click();
  await page.clock.runFor(150);
  await frameButton(page, 'Play sequence').click();
  await frameButton(page, 'Phosphor').focus();
  await page.clock.runFor(150);
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await expect(frameButton(page, 'Lilac')).toBeFocused();
  await expect(frameButton(page, 'Lilac')).toHaveAttribute('aria-pressed', 'true');
  await expect(frameButton(page, 'Lilac')).toHaveAttribute('tabindex', '0');
  await page.keyboard.press('ArrowRight');
  await expect(frameButton(page, 'Mint')).toBeFocused();
  await expect(frameButton(page, 'Mint')).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(page.locator('.pg-palette button[tabindex="0"]')).toBeFocused();
});

test('passive field content and disabled controls do not interrupt playback', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const status = page.locator('.playground-status');
  const hint = page.locator('#pg-text-hint');
  const undo = frameButton(page, 'Undo');
  await hint.scrollIntoViewIfNeeded();
  const hintBounds = await hint.boundingBox();
  await page.mouse.move(hintBounds.x + hintBounds.width / 2, hintBounds.y + hintBounds.height / 2);
  await page.mouse.down();
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await expect(status).toContainText('Playing sequence.');
  await page.mouse.up();

  await expect(undo).toBeDisabled();
  const undoBounds = await undo.boundingBox();
  await page.mouse.move(undoBounds.x + undoBounds.width / 2, undoBounds.y + undoBounds.height / 2);
  await page.mouse.down();
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(status).toContainText('Playing sequence.');
  await page.mouse.up();

  // The associated label remains an actionable part of its text control.
  await page.locator('label[for="pg-text"]').click();
  const caption = page.getByRole('textbox', { name: 'Caption', exact: true });
  await expect(caption).toBeFocused();
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(status).toContainText('Paused while using controls.');
  await caption.press('Escape');
  await page.clock.runFor(150);
  await expect(status).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
});

test('click-only Copy code activation restarts the interval and copies the full design', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await captureCopy(page);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3200);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await frameButton(page, 'Copy code · 3 frames').evaluate(element => element.click());
  expect(await page.evaluate(() => window.copied)).toMatch(/STUDIO[\s\S]+ATLAS[\s\S]+TOOLKIT/);
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3150);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await page.clock.runFor(350);
  await expect(counter(page)).toContainText('Frame 2 of 3');
});

function playbackControls(page) {
  const editor = page.locator('.playground');
  const control = (role, name) => editor.getByRole(role, { name, exact: true });
  async function kind(target, expected) {
    const kinds = await target.evaluateAll(elements => elements.map(element =>
      element.closest('[data-playback-control]')?.getAttribute('data-playback-control')));
    expect(kinds.length).toBeGreaterThan(0);
    expect(kinds.every(value => value === expected)).toBe(true);
  }
  async function radios(name) {
    await kind(control('radiogroup', name).getByRole('radio'), 'press');
  }
  async function scrubbers(names) {
    for (const name of names) {
      await kind(control('slider', name), 'press');
      await kind(control('spinbutton', name + ' value'), 'number');
    }
  }
  return { editor, control, kind, radios, scrubbers };
}

test('frame controller settings declare their playback interaction type', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { editor, control, kind, radios, scrubbers } = playbackControls(page);
  await radios('Mode');
  await control('radio', 'Image').check();
  await radios('Image source');
  await control('radio', 'PNG or JPEG').check();
  await radios('Image tone');
  await kind(control('button', 'Choose image'), 'popup');
  await control('radio', 'SVG').check();
  await control('radio', 'Image + text').check();

  await radios('Text alignment');
  await kind(control('combobox', 'SVG preset'), 'popup');
  await kind(control('textbox', 'Caption'), 'entry');
  await control('combobox', 'SVG preset').click();
  await page.getByRole('option', { name: 'Custom path', exact: true }).click();
  await kind(control('textbox', 'SVG path'), 'entry');
  await scrubbers(['SVG scale']);
  await kind(editor.locator('.pg-palette button'), 'press');
  await kind(control('button', 'Choose a custom color'), 'popup');
  await kind(control('textbox', 'Frame color hex'), 'entry');
  await numeric(page, 'SVG scale', 1.2);
  await kind(control('button', 'Reset SVG scale'), 'press');
  await kind(control('button', 'Reset frame defaults'), 'press');
});

test('sequence, advanced and toolbar controls declare their playback interaction type', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { editor, control, kind, radios, scrubbers } = playbackControls(page);
  await control('button', 'Animation').click();
  await kind(control('combobox', 'Transition'), 'popup');
  await scrubbers(['Animation duration', 'Frame interval']);
  for (const name of ['Loop', 'Click glyph to advance']) await kind(control('switch', name), 'press');
  await numeric(page, 'Frame interval', 1200);
  await kind(control('button', 'Reset animation defaults'), 'press');

  await control('button', 'Appearance').click();
  await radios('Display style');
  await scrubbers(['Glyph size', 'Glow radius']);
  await numeric(page, 'Glyph size', 20);
  await kind(control('button', 'Reset appearance defaults'), 'press');

  await control('button', 'Advanced').click();
  await radios('Grid height');
  await scrubbers(['Grid width', 'Fixed height', 'Letter spacing', 'Line gap', 'Node gap']);
  for (const name of ['Autoplay', 'Branding badge', 'Wrap text']) await kind(control('switch', name), 'press');
  await kind(control('textbox', 'Accessible label'), 'entry');
  await numeric(page, 'Grid width', 60);
  await kind(control('button', 'Reset advanced defaults'), 'press');

  for (const name of ['Frame', 'Animation', 'Appearance', 'Advanced', 'Undo', 'Redo', 'Previous frame', 'Next frame',
    'Copy code · 3 frames', 'Download frame 1 as PNG']) await kind(control('button', name), 'press');
  for (const name of ['Add frame', 'Starter examples']) await kind(control('button', name), 'popup');
  await kind(control('combobox', 'Code format'), 'popup');
  await kind(editor.locator('.playground-timeline [id^="playground-frame-"]:is(button)'), 'press');
  await expect(editor.locator('.playground-play')).not.toHaveAttribute('data-playback-control');
  await expect(editor.locator('#pg-mode-label')).not.toHaveAttribute('data-playback-control');
});

test('toolbar and export menus hold playback until dismissal or confirmation', async ({ page }) => {
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frameButton(page, 'Animation').click();
  await numeric(page, 'Frame interval', 1200);
  await frameButton(page, 'Frame 1: STUDIO').click();
  await frameButton(page, 'Play sequence').click();
  const status = page.locator('.playground-status');

  // Passive inspector content has no interaction hold.
  const label = await page.locator('#pg-mode-label').boundingBox();
  await page.mouse.move(label.x + label.width / 2, label.y + label.height / 2);
  await page.mouse.down();
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await page.mouse.up();

  const format = page.getByRole('combobox', { name: 'Code format', exact: true });
  await format.click();
  await expect(status).toContainText('Paused while using controls.');
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await page.getByRole('option', { name: 'React', exact: true }).click();
  await expect(format).toHaveValue('React');
  await expect(counter(page)).toContainText('Frame 3 of 3');

  await frameButton(page, 'Add frame').click();
  await expect(status).toContainText('Paused while using controls.');
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await page.keyboard.press('Escape');
  await expect(counter(page)).toContainText('Frame 1 of 3');

  await frameButton(page, 'Mint').click();
  await frameButton(page, 'Starter examples').click();
  await page.getByRole('menuitemradio', { name: /Portfolio headline/ }).click();
  const confirmation = page.getByRole('dialog', { name: 'Replace sequence' });
  await expect(confirmation).toBeVisible();
  await expect(status).toContainText('Paused while using controls.');
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await confirmation.getByRole('button', { name: 'Cancel' }).click();
  await expect(confirmation).toBeHidden();
  // The centered dialog can leave the pointer over the glyph when it closes.
  await page.mouse.move(0, 0);
  await expect(counter(page)).toContainText('Frame 2 of 3');
});

test('frame and advanced reset actions retain their selected frame until activated', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const caption = page.getByRole('textbox', { name: 'Caption', exact: true });
  await caption.fill('EDITED');
  await page.clock.runFor(100);
  const resetFrame = frameButton(page, 'Reset frame defaults');
  await resetFrame.focus();
  await page.keyboard.down('Space');
  await page.clock.runFor(6900);
  await expect(resetFrame).toBeFocused();
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await page.keyboard.up('Space');
  await page.clock.runFor(100);
  await expect(caption).toHaveValue('STUDIO');
  await expect(frameButton(page, 'Frame')).toBeFocused();
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');

  // The Advanced reset affects both global grid settings and the current frame.
  await frameButton(page, 'Advanced').click();
  await numeric(page, 'Grid width', 60);
  const label = page.getByRole('textbox', { name: 'Accessible label', exact: true });
  await label.fill('SECOND FRAME');
  await page.clock.runFor(100);
  const resetAdvanced = frameButton(page, 'Reset advanced defaults');
  await resetAdvanced.focus();
  await page.keyboard.down('Space');
  await page.clock.runFor(6900);
  await expect(resetAdvanced).toBeFocused();
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await page.keyboard.up('Space');
  await page.clock.runFor(100);
  await expect(label).toHaveValue('');
  await expect(page.getByRole('slider', { name: 'Grid width' })).toHaveValue('52');
  await expect(frameButton(page, 'Advanced')).toBeFocused();
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
});

test('changing transition keeps playback running and Play resumes from the current frame', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(glyph(page)).toBeInViewport();
  await expect(frameButton(page, 'Pause')).toBeVisible();

  await frameButton(page, 'Animation').click();
  const transition = page.getByRole('combobox', { name: 'Transition', exact: true });
  await transition.click();
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await page.getByRole('option', { name: 'Clustered dissolve', exact: true }).click();
  await expect(transition).toHaveValue('Clustered dissolve');
  await expect(frameButton(page, 'Pause')).toBeVisible();

  // Playback continues with the newly selected transition while focus remains on Transition.
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await expect(stage(page).locator('.nanodes-handoff')).toBeVisible();
  await page.clock.runFor(400);

  // Stopping on Frame 2 and clicking Play continues from Frame 2 -> Frame 3 without snapping to Frame 1.
  await frameButton(page, 'Frame 2: ATLAS').click();
  await expect(frameButton(page, 'Play sequence')).toBeVisible();
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await frameButton(page, 'Play sequence').click();
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(stage(page).locator('.nanodes-handoff')).toBeVisible();
});

test('sequence inspector controls preserve playback, including remounts and manual Pause', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(glyph(page)).toBeInViewport();
  await captureCopy(page);
  const copy = frameButton(page, 'Copy code · 3 frames');
  const control = name => page.getByRole('switch', { name, exact: true });
  const group = name => page.getByRole('radiogroup', { name, exact: true });
  let interval = 3400;

  async function continues(change) {
    await change();
    await page.clock.runFor(150);
    await expect(copy).toBeEnabled();
    await expect(frameButton(page, 'Pause')).toBeVisible();
    await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
    const before = await counter(page).innerText();
    await page.clock.runFor(interval + 20);
    await expect(counter(page)).not.toHaveText(before);
  }

  await frameButton(page, 'Animation').click();
  await numeric(page, 'Frame interval', 700);
  interval = 700;
  await continues(() => numeric(page, 'Animation duration', 120));
  await continues(() => control('Click glyph to advance').uncheck());
  await expect(glyph(page)).toHaveAttribute('role', 'img');
  await frameButton(page, 'Appearance').click();
  await continues(() => numeric(page, 'Glyph size', 22));
  await continues(() => numeric(page, 'Glow radius', 4));
  await continues(() => group('Display style').getByRole('radio', { name: 'Text', exact: true }).check());
  await expect(stage(page)).toHaveClass(/nanodes-text/);
  await frameButton(page, 'Advanced').click();
  await continues(() => numeric(page, 'Grid width', 60));
  await continues(() => group('Grid height').getByRole('radio', { name: 'Auto', exact: true }).check());
  await continues(() => group('Grid height').getByRole('radio', { name: 'Fixed', exact: true }).check());
  await continues(() => numeric(page, 'Fixed height', 24));
  await continues(() => control('Branding badge').uncheck());
  await expect(stage(page).getByRole('link')).toHaveCount(0);

  // A copied design keeps current settings, while the selection can advance.
  await copy.click();
  const copied = await page.evaluate(() => window.copied);
  expect(copied).toContain('"interval": 700');
  expect(copied).toContain('"duration": 120');
  expect(copied).toContain('"variant": "text"');
  expect(copied).toContain('"branding": false');
  expect(copied).toContain('"advanceOnClick": false');
  expect(copied).toContain('"columns": 60');
  expect(copied).toContain('"rows": 24');
  expect(copied).toContain('"glyphSize": 22');
  expect(copied).toContain('"glowRadius": 4');

  await frameButton(page, 'Pause').click();
  const paused = await counter(page).innerText();
  await numeric(page, 'Glyph size', 24);
  await numeric(page, 'Animation duration', 160);
  await page.clock.runFor(2000);
  await expect(counter(page)).toHaveText(paused);
  await expect(frameButton(page, 'Resume')).toBeVisible();
  await frameButton(page, 'Resume').click();
  await page.clock.runFor(720);
  await expect(counter(page)).not.toHaveText(paused);

  await control('Autoplay').uncheck();
  await expect(frameButton(page, 'Play sequence')).toBeVisible();
  const stopped = await counter(page).innerText();
  await page.clock.runFor(1400);
  await expect(counter(page)).toHaveText(stopped);
  await control('Autoplay').check();
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(100);
  await page.clock.runFor(720);
  await expect(counter(page)).not.toHaveText(stopped);

  await control('Loop').uncheck();
  await page.clock.runFor(150);
  await page.clock.runFor(2400);
  await expect(frameButton(page, 'Replay')).toBeVisible();
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await control('Loop').check();
  await expect(frameButton(page, 'Replay')).toBeVisible();
});

test('playback status distinguishes active edits from requested autoplay', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const status = page.locator('.playground-status');
  const currentTab = page.locator('#playground-frame-project-spark');
  await page.clock.runFor(100);
  await expect(status).toContainText('Playing sequence.');
  const caption = page.getByRole('textbox', { name: 'Caption', exact: true });
  await caption.fill('STUDIO EDIT');
  await page.clock.runFor(100);
  await expect(status).toContainText('Paused while using controls.');
  await expect(status).not.toContainText('Playing sequence.');
  await expect(currentTab).toHaveAccessibleDescription(/Playback held/);
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await page.clock.runFor(6900);
  await expect(caption).toBeFocused();
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(status).toContainText('Paused while using controls.');
  await caption.press('Control+Enter');
  await page.clock.runFor(150);
  await expect(status).toContainText('Playing sequence.');
  await expect(status).not.toContainText('Paused while using controls.');
  await expect(currentTab).toHaveAccessibleDescription(/Playing/);
  await frameButton(page, 'Pause').click();
  await expect(status).toContainText('Sequence paused.');
  await expect(currentTab).not.toHaveAccessibleDescription(/Playing|Playback held/);
});

test('multi-step text and number editors keep their frame until the user finishes', async ({ page }) => {
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frameButton(page, 'Animation').click();
  await numeric(page, 'Frame interval', 1200);
  await frameButton(page, 'Frame 1: STUDIO').click();
  await frameButton(page, 'Play sequence').click();
  const readout = page.getByRole('spinbutton', { name: 'SVG scale value' });
  await readout.click();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await readout.fill('1.2');
  await expect(readout).toBeFocused();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(readout).toHaveValue('1.2');
  await readout.press('Enter');
  await expect(page.getByRole('slider', { name: 'SVG scale' })).toHaveValue('1.2');
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await expect(counter(page)).toContainText('Frame 2 of 3');

  const hex = page.getByRole('textbox', { name: 'Frame color hex' });
  await hex.fill('#abc');
  await expect(hex).toBeFocused();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await expect(hex).toHaveValue('#abc');
  await hex.press('Enter');
  await expect(hex).toHaveValue('#aabbcc');
  await expect(art(page)).toHaveCSS('color', 'rgb(170, 187, 204)');
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await expect(counter(page)).toContainText('Frame 3 of 3');

  const align = page.getByRole('radiogroup', { name: 'Text alignment' }).getByRole('radio', { name: 'Right', exact: true });
  await align.check();
  await expect(counter(page)).toContainText('Frame 1 of 3');

  await frameButton(page, 'Advanced').click();
  const label = page.getByRole('textbox', { name: 'Accessible label', exact: true });
  await label.focus();
  await expect(page.locator('.playground-status')).toContainText('Paused while using controls.');
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await label.fill('Edited studio');
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await label.press('Enter');
  await expect(counter(page)).toContainText('Frame 2 of 3');

  await captureCopy(page);
  await frameButton(page, 'Copy code · 3 frames').click();
  const code = await page.evaluate(() => window.copied);
  expect(code).toContain('"scale": 1.2');
  expect(code).toContain('"color": "#aabbcc"');
  expect(code).toContain('"align": "right"');
  expect(code).toContain('Edited studio');
});

test('the custom color picker holds its frame until Done, Escape or an outside action', async ({ page }) => {
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frameButton(page, 'Animation').click();
  await numeric(page, 'Frame interval', 1200);
  await frameButton(page, 'Frame 1: STUDIO').click();
  await frameButton(page, 'Play sequence').click();
  const trigger = frameButton(page, 'Choose a custom color');
  const picker = page.getByRole('dialog', { name: 'Choose a custom color' });
  const hex = page.getByRole('textbox', { name: 'Frame color hex' });
  const status = page.locator('.playground-status');

  await trigger.click();
  await expect(picker).toBeVisible();
  await expect(status).toContainText('Paused while using controls.');
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  const previousColor = await hex.inputValue();
  const hue = picker.getByRole('slider', { name: 'Color hue' });
  await hue.press('ArrowRight');
  await expect(hex).not.toHaveValue(previousColor);
  const chosenColor = await hex.inputValue();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: 'Done' }).click();
  await expect(picker).toBeHidden();
  await expect(counter(page)).toContainText('Frame 2 of 3');

  await trigger.click();
  await expect(picker).toBeVisible();
  await hue.press('Escape');
  await expect(picker).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(counter(page)).toContainText('Frame 3 of 3');

  await trigger.click();
  await expect(picker).toBeVisible();
  await frameButton(page, 'Mint').click();
  await expect(picker).toBeHidden();
  await expect(hex).toHaveValue('#a7deca');
  await expect(counter(page)).toContainText('Frame 1 of 3');

  await trigger.click();
  await expect(picker).toBeVisible();
  await frameButton(page, 'Pause').click();
  await expect(picker).toBeHidden();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(frameButton(page, 'Resume')).toBeVisible();
  await captureCopy(page);
  await frameButton(page, 'Copy code · 3 frames').click();
  const code = await page.evaluate(() => window.copied);
  expect(code).toContain(chosenColor);
  expect(code).toContain('#a7deca');
});

test('frame edits resume on completion, and validation gates playback and exports', async ({ page }) => {
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(glyph(page)).toBeInViewport();
  await frameButton(page, 'Animation').click();
  await numeric(page, 'Frame interval', 1200);
  await frameButton(page, 'Frame 1: STUDIO').click();
  await frameButton(page, 'Play sequence').click();
  await captureCopy(page);
  const copy = frameButton(page, 'Copy code · 3 frames');
  const caption = page.getByRole('textbox', { name: 'Caption', exact: true });
  await caption.fill('EDITED');
  await expect(caption).toBeFocused();
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(glyph(page)).toHaveAccessibleName('Spark: EDITED. Next frame');
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await caption.press('Control+Enter');
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await page.getByRole('button', { name: 'Mint', exact: true }).click();
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await expect(art(page)).toHaveCSS('color', 'rgb(167, 222, 202)');
  await expect(counter(page)).toContainText('Frame 3 of 3');

  await caption.fill('@');
  await expect(caption).toHaveAttribute('aria-invalid', 'true');
  await expect(copy).toBeDisabled();
  await expect(frameButton(page, 'Download frame 3 as PNG')).toBeDisabled();
  await frameButton(page, 'Animation').focus();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await caption.fill('TOOLKIT');
  await expect(copy).toBeEnabled();
  await expect(frameButton(page, 'Download frame 3 as PNG')).toBeEnabled();
  await copy.click();
  expect(await page.evaluate(() => window.copied)).toContain('EDITED');
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await frameButton(page, 'Pause').click();
  await page.getByRole('textbox', { name: 'Caption', exact: true }).fill('PAUSED');
  await copy.focus();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(frameButton(page, 'Resume')).toBeVisible();
});

test('autoplay queues replay at an invalid final frame and manual Pause cancels the request', async ({ page }) => {
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frameButton(page, 'Animation').click();
  await page.getByRole('switch', { name: 'Loop', exact: true }).uncheck();
  await numeric(page, 'Frame interval', 1200);
  await frameButton(page, 'Advanced').click();
  const autoplay = page.getByRole('switch', { name: 'Autoplay', exact: true });
  const caption = page.getByRole('textbox', { name: 'Caption', exact: true });
  await autoplay.uncheck();
  await frameButton(page, 'Frame 3: TOOLKIT').click();
  await caption.fill('@');
  await expect(caption).toHaveAttribute('aria-invalid', 'true');
  await autoplay.check();
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await caption.fill('TOOLKIT');
  await expect(caption).toBeFocused();
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await caption.press('Control+Enter');
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(counter(page)).toContainText('Frame 2 of 3');

  await autoplay.uncheck();
  await frameButton(page, 'Frame 3: TOOLKIT').click();
  await caption.fill('@');
  await expect(caption).toHaveAttribute('aria-invalid', 'true');
  await autoplay.check();
  await frameButton(page, 'Pause').click();
  await caption.fill('TOOLKIT');
  await expect(caption).toHaveAttribute('aria-invalid', 'false');
  await page.waitForTimeout(2200);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(frameButton(page, 'Resume')).toBeVisible();
  await frameButton(page, 'Resume').click();
  await expect(counter(page)).toContainText('Frame 1 of 3');
});

test('valid one-shot replay waits for hover to clear and manual Pause cancels the request', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frameButton(page, 'Animation').click();
  await page.getByRole('switch', { name: 'Loop', exact: true }).uncheck();
  await frameButton(page, 'Advanced').click();
  const autoplay = page.getByRole('switch', { name: 'Autoplay', exact: true });
  await autoplay.uncheck();
  await frameButton(page, 'Frame 3: TOOLKIT').click();
  await autoplay.scrollIntoViewIfNeeded();
  await glyph(page).hover();
  await autoplay.press('Space');
  await expect(autoplay).toBeChecked();
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(page.locator('.playground-status')).toContainText('Paused while inspecting preview.');

  await captureCopy(page);
  await frameButton(page, 'Copy code · 3 frames').press('Enter');
  const code = await page.evaluate(() => window.copied);
  expect(code).toMatch(/Spark: STUDIO[\s\S]+Orbit: ATLAS[\s\S]+Blocks: TOOLKIT/);
  expect(code).toContain('"autoplay": true');
  expect(code).toContain('"loop": false');
  expect(await glyph(page).evaluate(element => element.matches(':hover'))).toBe(true);
  // Finish the keyboard Copy interaction while the independent hover hold is still active.
  await page.clock.runFor(150);
  await expect(counter(page)).toContainText('Frame 3 of 3');

  await page.mouse.move(0, 0);
  await page.clock.runFor(100);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await page.clock.runFor(7000);
  await expect(frameButton(page, 'Replay')).toBeVisible();
  await expect(counter(page)).toContainText('Frame 3 of 3');

  await glyph(page).hover();
  await frameButton(page, 'Replay').press('Enter');
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await frameButton(page, 'Pause').press('Enter');
  await page.mouse.move(0, 0);
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(frameButton(page, 'Resume')).toBeVisible();
  await frameButton(page, 'Resume').click();
  await expect(counter(page)).toContainText('Frame 1 of 3');
});

test('one-shot playback finishes on a settled final frame while the glyph is hovered', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await frameButton(page, 'Animation').click();
  await page.getByRole('switch', { name: 'Loop', exact: true }).uncheck();
  await numeric(page, 'Frame interval', 500);
  await numeric(page, 'Animation duration', 1000);
  await page.clock.runFor(100);
  await frameButton(page, 'Frame 3: TOOLKIT').click();
  const finalArt = await art(page).textContent();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frameButton(page, 'Play sequence').click();
  await glyph(page).click();
  await glyph(page).click();
  await expect(counter(page)).toContainText('Frame 3 of 3');
  await expect(glyph(page)).toHaveAttribute('aria-disabled', 'true');
  await page.clock.runFor(600);
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await page.clock.runFor(500);
  await expect(frameButton(page, 'Replay')).toBeVisible();
  expect(await art(page).textContent()).toBe(finalArt);
  expect(await glyph(page).evaluate(element => element.matches(':hover'))).toBe(true);
  await frameButton(page, 'Replay').click();
  // Pointer leave and replay can be processed in the same turn. Release any queued replay.
  await page.clock.runFor(100);
  await expect(counter(page)).toContainText('Frame 1 of 3');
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

  const panel = page.locator('.playground-layout');
  await panel.evaluate(shell => {
    window.scrollBy({ top: shell.getBoundingClientRect().bottom - 115, behavior: 'instant' });
  });
  await expect.poll(() => panel.evaluate(shell => {
    const stage = shell.querySelector('.playground-main');
    const { bottom, left, right } = shell.getBoundingClientRect();
    const hitStage = x => stage.contains(document.elementFromPoint(x, bottom - 2));
    return {
      flush: Math.abs(stage.getBoundingClientRect().bottom - bottom) <= 1,
      statusFits: stage.querySelector('.playground-status').getBoundingClientRect().bottom < stage.getBoundingClientRect().bottom,
      center: hitStage((left + right) / 2),
      leftCorner: hitStage(left + 2),
      rightCorner: hitStage(right - 2),
    };
  })).toEqual({ flush: true, statusFits: true, center: true, leftCorner: false, rightCorner: false });
});

test('glyph input, transport and frame strip select the same editable frame', async ({ page }) => {
  const animation = frameButton(page, 'Animation');
  await expect(section(page, 'Animation').getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  await animation.click();
  await page.getByRole('switch', { name: 'Loop', exact: true }).uncheck();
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
    await frameButton(page, 'Animation').click();
    await page.getByRole('switch', { name: 'Loop', exact: true }).uncheck();
    await frameButton(page, 'Animation').click();
    await frameButton(page, 'Frame 1: STUDIO').click();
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
        const download = element.closest('.glyph-surface').querySelector('.pg-download').getBoundingClientRect();
        const inset = parseFloat(style.right);
        const corner = parseFloat(style.getPropertyValue('--pg-focus-corner'));
        return {
          centerOffset: Math.abs(download.left + download.width / 2 - mark.left - mark.width / 2),
          edgeOffset: Math.abs(download.top - display.top + download.height / 2 - (display.bottom - mark.bottom + mark.height / 2)),
          clear: download.bottom < badgeRect.top && download.top >= display.top + inset + corner,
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
      expect(markers.centerOffset).toBeLessThan(1);
      expect(markers.edgeOffset).toBeLessThan(1);
      expect(markers.clear).toBe(true);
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
      await expect(frameButton(page, 'Download frame 1 as PNG')).toBeFocused();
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
    await frameButton(page, 'Frame 1: STUDIO').click();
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
    await page.getByRole('switch', { name: 'Loop', exact: true }).uncheck();
    await numeric(page, 'Frame interval', 500);
    await numeric(page, 'Animation duration', 0);
    // Keep the whole stage onscreen when the transport is near the viewport edge.
    const editor = page.locator('.playground');
    const showStage = () => editor.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await showStage();
    await expect(glyph(page)).toBeInViewport();
    await frameButton(page, 'Frame 1: STUDIO').click();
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
      if (width <= 880) expect(dimensions.panel).toBe(dimensions.stage);
      else expect(dimensions.panel).toBeGreaterThan(dimensions.stage);
      expect(dimensions.dockInset).toBeGreaterThanOrEqual(8);
      expect(dimensions.modeFits).toBe(true);
      expect(dimensions.addInsideToolbar).toBe(true);
      expect(dimensions.addGap).toBe(8);
      expect(dimensions.gaps).toEqual([8, 8]);
      await expect(page.getByLabel('SVG preset')).toHaveCSS('height', '32px');
      const dock = page.getByRole('group', { name: 'Playback controls' });
      const play = dock.getByRole('button', { name: /^(Play sequence|Pause)$/ });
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
    const autoplay = page.getByRole('switch', { name: 'Autoplay', exact: true });
    await autoplay.uncheck();
    await autoplay.check();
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

async function captureCopy(page) {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async value => { window.copied = value; },
    } });
  });
}

test('Copy code uses current validated frames, including swatches and single frames', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await captureCopy(page);
  const copy = page.getByRole('button', { name: /^Copy code ·/ });
  await expect(copy).toHaveAccessibleName('Copy code · 3 frames');
  await expect(page.locator('.setup-block').getByRole('link', { name: 'Framework recipes' })).toHaveAttribute('href', /docs\/integrations.md$/);
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:10Z'));
  const caption = page.getByLabel('Caption', { exact: true });
  await caption.fill('NEW');
  await expect(copy).toBeDisabled();
  await expect(frameButton(page, 'Download frame 1 as PNG')).toBeDisabled();
  await copy.press('Enter');
  expect(await page.evaluate(() => window.copied)).toBeUndefined();
  await page.clock.runFor(100);
  await expect(copy).toBeEnabled();
  await page.clock.resume();
  await caption.fill('BAD!');
  await expect(copy).toBeDisabled();
  await expect(page.getByText('Last valid preview')).toBeVisible();
  await frameButton(page, 'Frame 2: ATLAS').click();
  await expect(copy).toBeDisabled();
  await expect(frameButton(page, 'Download frame 2 as PNG')).toBeDisabled();
  await frameButton(page, 'Remove frame 1: BAD!').click();
  await frameButton(page, 'Remove frame 2: TOOLKIT').click();
  await frameButton(page, 'Mint').click();
  await expect(copy).toBeEnabled();
  await expect(copy).toHaveAccessibleName('Copy code · 1 frame');
  await copy.press('Enter');
  await expect(page.locator('.pg-export-notice')).toHaveText('JavaScript copied for 1 frame.');
  const code = await page.evaluate(() => window.copied);
  expect(code).toContain('import "nanodes/styles.css"');
  expect(code).toContain('#a7deca');
  expect(code).toContain('Orbit: ATLAS');
  expect(code).toContain('display.destroy()');
  expect(code).not.toContain('setTimeout');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

async function downloadPng(page, number) {
  const pending = page.waitForEvent('download');
  await frameButton(page, `Download frame ${number} as PNG`).press('Enter');
  const download = await pending;
  expect(download.suggestedFilename()).toBe(`nanodes-frame-0${number}.png`);
  return readFile(await download.path());
}

async function rasterFixture(page, type) {
  const encoded = await page.evaluate(type => {
    const canvas = document.createElement('canvas');
    canvas.width = 60;
    canvas.height = 40;
    const ctx = canvas.getContext('2d');
    if (type === 'image/jpeg') {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 60, 40);
    }
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, 20, 40);
    ctx.fillStyle = type === 'image/png' ? 'rgba(0, 0, 0, 0.5)' : '#888';
    ctx.fillRect(20, 0, 20, 40);
    return canvas.toDataURL(type).split(',')[1];
  }, type);
  return Buffer.from(encoded, 'base64');
}

const rasterInput = page => page.locator('input[aria-label="PNG or JPEG file"]');

async function chooseRasterSource(page) {
  await page.getByRole('radio', { name: 'Image', exact: true }).check();
  await page.getByRole('radio', { name: 'PNG or JPEG', exact: true }).check();
}

test('cancelling the raster picker releases the frame hold without moving focus', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await chooseRasterSource(page);
  await rasterInput(page).setInputFiles({ name: 'original.png', mimeType: 'image/png', buffer: await rasterFixture(page, 'image/png') });
  await expect(page.getByText('original.png · 60 × 40')).toBeVisible();
  await page.clock.runFor(150);
  // Simulate an open native chooser, then its cancel event. Headless engines intercept it differently.
  await rasterInput(page).evaluate(input => { input.click = () => { input.dataset.pickerOpened = 'true'; }; });
  const replace = frameButton(page, 'Replace image');
  await replace.click();
  await expect(rasterInput(page)).toHaveAttribute('data-picker-opened', 'true');
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(page.locator('.playground-status')).toContainText('Paused while using controls.');
  await rasterInput(page).dispatchEvent('cancel', { bubbles: true });
  await page.clock.runFor(100);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');
});

test('pending raster input holds autoplay and manual Pause survives decoding', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(glyph(page)).toBeInViewport();
  await chooseRasterSource(page);
  const copy = frameButton(page, 'Copy code · 3 frames');
  const file = { name: 'deferred.png', mimeType: 'image/png', buffer: await rasterFixture(page, 'image/png') };
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function () {
      if (this.name === 'deferred.png') {
        return new Promise(resolve => { window.finishRead = () => read.call(this).then(resolve); });
      }
      return read.call(this);
    };
  });
  await rasterInput(page).setInputFiles(file);
  await expect(page.getByText('Reading image…')).toBeVisible();
  await frameButton(page, 'Animation').focus();
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(copy).toBeDisabled();
  await expect(frameButton(page, 'Download frame 1 as PNG')).toBeDisabled();
  await expect(frameButton(page, 'Pause')).toBeVisible();
  await page.evaluate(() => window.finishRead());
  await expect(page.getByText('deferred.png · 60 × 40')).toBeVisible();
  await page.clock.runFor(100);
  await expect(copy).toBeEnabled();
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');

  await frameButton(page, 'Frame 1: Raster image').click();
  await frameButton(page, 'Play sequence').click();
  await rasterInput(page).setInputFiles(file);
  await expect(page.getByText('Reading image…')).toBeVisible();
  await frameButton(page, 'Pause').click();
  await page.evaluate(() => window.finishRead());
  await expect(page.getByText('deferred.png · 60 × 40')).toBeVisible();
  await page.clock.runFor(6900);
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(frameButton(page, 'Resume')).toBeVisible();
  await expect(copy).toBeEnabled();
  await expect(frameButton(page, 'Download frame 1 as PNG')).toBeEnabled();
});

test('raster replacement survives sequence settings and joins the latest editor history', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.reload();
  await page.locator('.playground').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await chooseRasterSource(page);
  await captureCopy(page);
  const copy = frameButton(page, 'Copy code · 3 frames');
  await rasterInput(page).setInputFiles({ name: 'original.png', mimeType: 'image/png', buffer: await rasterFixture(page, 'image/png') });
  await expect(page.getByText('original.png · 60 × 40')).toBeVisible();
  await page.clock.runFor(100);
  await expect(copy).toBeEnabled();
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function () {
      if (this.name === 'replacement.jpg') {
        return new Promise(resolve => { window.finishRead = () => read.call(this).then(resolve); });
      }
      return read.call(this);
    };
  });
  await rasterInput(page).setInputFiles({ name: 'replacement.jpg', mimeType: 'image/jpeg', buffer: await rasterFixture(page, 'image/jpeg') });
  await expect(page.getByText('Reading image…')).toBeVisible();
  await frameButton(page, 'Appearance').click();
  await numeric(page, 'Glow radius', 4);
  await frameButton(page, 'Advanced').click();
  await numeric(page, 'Grid width', 60);
  await page.clock.runFor(6900);
  await expect(page.getByText('Reading image…')).toBeVisible();
  await expect(counter(page)).toContainText('Frame 1 of 3');
  await expect(copy).toBeDisabled();
  await expect(frameButton(page, 'Download frame 1 as PNG')).toBeDisabled();

  await page.evaluate(() => window.finishRead());
  await expect(page.getByText('replacement.jpg · 60 × 40')).toBeVisible();
  await page.clock.runFor(100);
  await expect(copy).toBeEnabled();
  await expect(frameButton(page, 'Download frame 1 as PNG')).toBeEnabled();
  await copy.click();
  const copied = await page.evaluate(() => window.copied);
  expect(copied).toContain('const frames =');
  expect(copied).toContain('"glowRadius": 4');
  expect(copied).toContain('"columns": 60');
  expect(copied).not.toContain('replacement.jpg');
  // Copy is a single-step action. Let its release paint schedule the fresh interval.
  await page.clock.runFor(150);
  await expect(page.locator('.playground-status')).toContainText('Playing sequence.');
  await page.clock.runFor(100);
  await page.clock.runFor(3500);
  await expect(counter(page)).toContainText('Frame 2 of 3');

  await frameButton(page, 'Undo').click();
  await page.clock.runFor(100);
  await expect(page.getByText('original.png · 60 × 40')).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Grid width' })).toHaveValue('60');
  await expect(page.getByRole('slider', { name: 'Glow radius' })).toHaveValue('4');
  await frameButton(page, 'Redo').click();
  await page.clock.runFor(100);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  await frameButton(page, 'Frame 1: Raster image').click();
  await expect(page.getByText('replacement.jpg · 60 × 40')).toBeVisible();
  await expect(copy).toBeEnabled();
});

test('PNG input fits the glyph grid and exports the current mixed sequence', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 800 });
  await captureCopy(page);
  await chooseRasterSource(page);
  const copy = frameButton(page, 'Copy code · 3 frames');
  await expect(copy).toBeDisabled();
  const file = { name: 'source-example.png', mimeType: 'image/png', buffer: await rasterFixture(page, 'image/png') };
  const chooser = page.waitForEvent('filechooser');
  await frameButton(page, 'Choose image').press('Enter');
  await (await chooser).setFiles(file);
  await expect(page.getByText('source-example.png · 60 × 40')).toBeVisible();
  await expect(copy).toBeEnabled();
  const rows = (await art(page).textContent()).split('\n');
  expect(rows).toHaveLength(20);
  expect(rows.every(row => row.length === 52)).toBe(true);
  expect(rows[10]).toMatch(/█.*▒.* +$/);
  expect(rows[10][46]).toBe(' ');

  await page.getByRole('radio', { name: 'Light details', exact: true }).check();
  await expect(page.getByText(/No visible glyphs/)).toBeVisible();
  await expect(copy).toBeDisabled();
  await frameButton(page, 'Undo').press('Enter');
  await expect(copy).toBeEnabled();
  await frameButton(page, 'Redo').press('Enter');
  await expect(copy).toBeDisabled();
  await frameButton(page, 'Undo').press('Enter');
  await frameButton(page, 'Advanced').click();
  await page.evaluate(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    window.canvasReads = 0;
    HTMLCanvasElement.prototype.getContext = function (...args) {
      const context = getContext.apply(this, args);
      if (args[0] === '2d' && context) {
        const getImageData = context.getImageData.bind(context);
        context.getImageData = (...rect) => {
          window.canvasReads++;
          return getImageData(...rect);
        };
      }
      return context;
    };
  });
  await numeric(page, 'Grid width', 60);
  await expect(copy).toBeEnabled();
  const widthChangeReads = await page.evaluate(() => window.canvasReads);
  expect(widthChangeReads).toBeGreaterThan(0);
  const inkWidth = rows => Math.max(...rows.map(row => row.trim().length));
  const beforeHeightEdit = inkWidth((await art(page).textContent()).split('\n'));
  await numeric(page, 'Fixed height', 21);
  await expect(copy).toBeEnabled();
  expect(await page.evaluate(() => window.canvasReads)).toBe(widthChangeReads);
  const sampled = await art(page).textContent();
  expect(sampled.split('\n')).toHaveLength(21);
  expect(sampled.split('\n').every(row => row.length === 60)).toBe(true);
  expect(inkWidth(sampled.split('\n'))).toBeGreaterThan(beforeHeightEdit);
  await page.getByRole('radio', { name: 'Auto', exact: true }).check();
  await expect(copy).toBeEnabled();
  const auto = await art(page).textContent();
  expect(auto.split('\n').length).toBeGreaterThan(21);
  await page.getByLabel('Frame color hex').fill('#ee5522');
  const png = await downloadPng(page, 1);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(await counter(page).textContent()).toContain('Frame 1 of 3');
  const pixels = await page.evaluate(async data => {
    const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const values = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    bitmap.close();
    let orange = 0;
    for (let i = 0; i < values.length; i += 4) {
      if (values[i] >= 215 && values[i + 1] < 100 && values[i + 2] < 65) orange++;
    }
    return { orange, corner: Array.from(values.slice(0, 4)) };
  }, png.toString('base64'));
  expect(pixels.orange).toBeGreaterThan(1000);
  expect(pixels.corner).toEqual([22, 27, 35, 255]);

  const format = page.getByRole('combobox', { name: 'Code format' });
  for (const label of ['JavaScript', 'React', 'Astro', 'Vue', 'Svelte']) {
    await format.click();
    await page.getByRole('option', { name: label, exact: true }).click();
    await copy.press('Enter');
    const code = await page.evaluate(() => window.copied);
    const payload = JSON.parse(code.match(/const frames = (\[[\s\S]+?\n\]);/)[1]);
    expect(payload).toHaveLength(3);
    expect(payload[0]).toEqual({ ascii: auto, label: 'Raster image', color: '#ee5522' });
    expect(payload[1].label).toBe('Orbit: ATLAS');
    expect(payload[2].label).toBe('Blocks: TOOLKIT');
    expect(code).not.toContain('source-example.png');
    expect(code).not.toContain('prepareFrames');
    expect(code).toContain('display.destroy()');
    if (label === 'Astro') {
      const serialize = code.match(/const design = ([\s\S]+?);\n---/)[1];
      const attribute = new Function('settings', 'frames', 'return ' + serialize)({}, payload);
      expect(attribute).toMatch(/^[\x20-\x7e]+$/);
      expect(JSON.parse(attribute).frames).toEqual(payload);
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('JPEG orientation, failed replacements and obsolete imports preserve the accepted design', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await chooseRasterSource(page);
  const jpeg = await rasterFixture(page, 'image/jpeg');
  // EXIF orientation 6 rotates the 60 × 40 source clockwise.
  const exif = Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000600000000000000', 'hex');
  const oriented = Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)]);
  await rasterInput(page).setInputFiles({ name: 'portrait.jpg', mimeType: 'image/jpeg', buffer: oriented });
  const copy = frameButton(page, 'Copy code · 3 frames');
  await expect(page.getByText('portrait.jpg · 40 × 60')).toBeVisible();
  await expect(copy).toBeEnabled();
  const original = await art(page).textContent();
  const rows = original.split('\n');
  expect(rows[1]).toContain('█');
  expect(rows.at(-2)).not.toContain('█');

  for (const [buffer, message] of [
    [Buffer.from('not an image'), /Choose a PNG or JPEG image/],
    [Buffer.from('89504e470d0a1a0a0000000d494844520000300000003000080600000000000000', 'hex'), /16 megapixels/],
    [oriented.subarray(0, 5), /incomplete or damaged/],
  ]) {
    await rasterInput(page).setInputFiles({ name: 'bad.jpg', mimeType: 'image/jpeg', buffer });
    await expect(page.locator('#pg-raster-error')).toHaveText(message);
    await expect(page.locator('#pg-raster-error')).toContainText('Kept the previous image.');
    await expect(copy).toBeEnabled();
    expect(await art(page).textContent()).toBe(original);
  }

  const transparent = await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]);
  await rasterInput(page).setInputFiles({ name: 'transparent.png', mimeType: 'image/png', buffer: Buffer.from(transparent, 'base64') });
  await expect(page.locator('#pg-raster-error')).toHaveText('This image has no visible pixels. Kept the previous image.');
  await expect(page.getByText('portrait.jpg · 40 × 60')).toBeVisible();
  await expect(copy).toBeEnabled();
  await expect(frameButton(page, 'Download frame 1 as PNG')).toBeEnabled();
  expect(await art(page).textContent()).toBe(original);

  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function () {
      if (this.name === 'slow.jpg') {
        return new Promise(resolve => { window.finishRead = () => read.call(this).then(resolve); });
      }
      return read.call(this);
    };
  });
  await rasterInput(page).setInputFiles({ name: 'slow.jpg', mimeType: 'image/jpeg', buffer: jpeg });
  await expect(page.getByText('Reading image…')).toBeVisible();
  await expect(copy).toBeDisabled();
  await expect(frameButton(page, 'Download frame 1 as PNG')).toBeDisabled();
  await frameButton(page, 'Frame 2: ATLAS').click();
  await page.evaluate(() => window.finishRead());
  await frameButton(page, 'Frame 1: Raster image').click();
  await expect(page.getByText('portrait.jpg · 40 × 60')).toBeVisible();
  await expect(copy).toBeEnabled();
  expect(await art(page).textContent()).toBe(original);
});

test('the README banner starter samples Saturn and exports one static frame', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await captureCopy(page);
  const starters = frameButton(page, 'Starter examples');
  await starters.press('Enter');
  await page.getByRole('menuitemradio', { name: /README banner/ }).press('Enter');
  await expect(counter(page)).toHaveText('Frame 1 of 1');
  await expect(glyph(page)).toHaveAccessibleName('Saturn with rings and stars');
  await expect(glyph(page)).toHaveAttribute('role', 'img');
  await expect(frameButton(page, 'Play sequence')).toBeDisabled();
  await expect(page.getByText('saturn.png · 426 × 234')).toBeVisible();
  const original = await art(page).textContent();
  expect(original).toMatch(/[░▒▓]/);
  expect(original).toContain('█');
  const png = await downloadPng(page, 1);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  const copy = frameButton(page, 'Copy code · 1 frame');
  await copy.press('Enter');
  const code = await page.evaluate(() => window.copied);
  expect(JSON.parse(code.match(/const frames = (\[[\s\S]+?\n\]);/)[1])).toEqual([
    { ascii: original, label: 'Saturn with rings and stars', color: '#a9c8ff' },
  ]);
  const response = await page.request.get('/starters/saturn.png');
  await rasterInput(page).setInputFiles({ name: 'same-saturn.png', mimeType: 'image/png', buffer: await response.body() });
  await expect(page.getByText('same-saturn.png · 426 × 234')).toBeVisible();
  await expect(copy).toBeEnabled();
  expect(await art(page).textContent()).toBe(original);
  expect((await downloadPng(page, 1)).equals(png)).toBe(true);
  await rasterInput(page).setInputFiles({ name: 'different.png', mimeType: 'image/png', buffer: await rasterFixture(page, 'image/png') });
  await expect(page.getByText('different.png · 60 × 40')).toBeVisible();
  await expect(copy).toBeEnabled();
  expect(await art(page).textContent()).not.toBe(original);
  await expect(frameButton(page, 'Reset frame defaults')).toBeVisible();
  await frameButton(page, 'Reset frame defaults').press('Enter');
  await expect(page.getByText('saturn.png · 426 × 234', { exact: true })).toBeVisible();
  await expect(copy).toBeEnabled();
  expect((await downloadPng(page, 1)).equals(png)).toBe(true);
  await copy.press('Enter');
  expect(await page.evaluate(() => window.copied)).toBe(code);
  await frameButton(page, 'Undo').press('Enter');
  await expect(page.getByText('different.png · 60 × 40')).toBeVisible();
  await frameButton(page, 'Redo').press('Enter');
  await expect(page.getByText('saturn.png · 426 × 234', { exact: true })).toBeVisible();
  await frameButton(page, 'Advanced').press('Enter');
  await numeric(page, 'Fixed height', 3);
  await numeric(page, 'Grid width', 8);
  await expect(copy).toBeEnabled();
  const compact = (await art(page).textContent()).split('\n');
  expect(compact).toHaveLength(3);
  expect(compact.every(row => row.length === 8)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('Animation offers three dissolves and carries the selected transition into exports', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await captureCopy(page);
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 60_000);
  await frameButton(page, 'Animation').click();
  const transition = page.getByRole('combobox', { name: 'Transition', exact: true });
  const labels = ['Shimmer', 'Seeded scatter', 'Ordered dither', 'Clustered dissolve', 'None'];
  await expect(transition).toHaveValue('Shimmer');
  await transition.press('ArrowDown');
  await expect(page.getByRole('option')).toHaveText(labels);
  await transition.press('Escape');
  await numeric(page, 'Animation duration', 800);
  await page.clock.runFor(100);

  const sourceTab = frameButton(page, 'Frame 1: STUDIO');
  const targetTab = frameButton(page, 'Frame 2: ATLAS');
  const artwork = art(page);
  const source = await artwork.textContent();
  await targetTab.click();
  const target = await artwork.textContent();
  expect(target).not.toBe(source);

  const midpoints = new Set();
  for (const [i, value] of ['scatter', 'dither', 'cluster'].entries()) {
    await sourceTab.click();
    await transition.click();
    await page.getByRole('option', { name: labels[i + 1], exact: true }).click();
    await expect(transition).toHaveValue(labels[i + 1]);
    await frameButton(page, 'Next frame').press('Enter');
    await page.clock.runFor(400);
    const current = await artwork.evaluate(anchor => {
      const layers = [...anchor.parentElement.querySelectorAll('.nanodes-handoff-layer:not([hidden])')];
      return Array.from(anchor.textContent, (cell, i) => cell === '\n' ? cell :
        layers.find(layer => layer.textContent[i] !== ' ')?.textContent[i] ?? ' ').join('');
    });
    expect(current).not.toBe(source);
    expect(current).not.toBe(target);
    expect([...current].every((cell, index) => source[index] !== target[index] || cell === source[index])).toBe(true);
    expect([...current].some((cell, index) => cell !== source[index] && cell !== target[index])).toBe(true);
    midpoints.add(current);
    const png = await downloadPng(page, 2);
    await page.clock.runFor(480);
    expect(await artwork.textContent()).toBe(target);
    expect((await downloadPng(page, 2)).equals(png)).toBe(true);
    await page.getByRole('button', { name: 'Copy code · 3 frames' }).press('Enter');
    expect(await page.evaluate(() => window.copied)).toContain('"transition": "' + value + '"');
  }
  expect(midpoints.size).toBe(3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#playground-motion-note')).toContainText('Reduced motion is on');
  await frameButton(page, 'Previous frame').press('Enter');
  await expect.poll(() => artwork.textContent()).toBe(source);
  await expect(transition).toHaveValue('Clustered dissolve');
  await frameButton(page, 'Reset animation defaults').press('Enter');
  await expect(transition).toHaveValue('Shimmer');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('Download PNG uses only the selected validated frame and its current color', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await frameButton(page, 'Frame 2: ATLAS').click();
  await page.getByLabel('Frame color hex').fill('#ee5522');
  await page.setViewportSize({ width: 320, height: 800 });
  const bytes = await downloadPng(page, 2);
  await expect(counter(page)).toContainText('Frame 2 of 3');
  expect(bytes.subarray(1, 4).toString()).toBe('PNG');
  const colors = await page.evaluate(async data => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
    let orange = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] > 215 && pixels[i + 1] < 100 && pixels[i + 2] < 60) orange++;
    }
    return { orange, width: image.width, height: image.height, corner: [...pixels.slice(0, 4)] };
  }, bytes.toString('base64'));
  expect(colors.orange).toBeGreaterThan(1000);
  expect(colors.corner).toEqual([22, 27, 35, 255]);
  expect(colors.width).toBe(1440);
  expect(colors.height).toBe(948);
  await frameButton(page, 'Frame 1: STUDIO').click();
  expect(bytes.equals(await downloadPng(page, 1))).toBe(false);
});

test('Copy code exports the full sequence and reports a blocked clipboard', async ({ page }) => {
  await captureCopy(page);
  await frameButton(page, 'Frame 2: ATLAS').click();
  await page.getByLabel('Caption', { exact: true }).fill('MIX');
  const copy = page.getByRole('button', { name: /^Copy code ·/ });
  await copy.click();
  const code = await page.evaluate(() => window.copied);
  expect(code).toMatch(/Spark: STUDIO[\s\S]+Orbit: MIX[\s\S]+Blocks: TOOLKIT/);
  const notice = page.locator('.pg-export-notice');
  await expect(notice).toHaveText('JavaScript copied for all 3 frames.');
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('Blocked'); }; });
  await copy.click();
  await expect(notice).toContainText('Copy failed');
  await expect(frameButton(page, 'Download frame 2 as PNG')).toBeEnabled();
});

test('Copy code exports the selected framework with the current sequence', async ({ page }) => {
  await captureCopy(page);
  const format = page.getByRole('combobox', { name: 'Code format' });
  const copy = page.getByRole('button', { name: 'Copy code · 3 frames' });
  await expect(format).toHaveValue('JavaScript');
  const variants = {
    React: 'export default function NanodesDesign()', Astro: 'disconnectedCallback()',
    Vue: 'onUnmounted', Svelte: 'onMount', JavaScript: 'export const destroy',
  };
  for (const [label, lifecycle] of Object.entries(variants)) {
    await format.click();
    await page.getByRole('option', { name: label, exact: true }).click();
    await expect(copy).toHaveAttribute('aria-description', `Copy ${label} for the entire sequence and its settings.`);
    await copy.press('Enter');
    const code = await page.evaluate(() => window.copied);
    expect(code).toContain(lifecycle);
    expect(code).toContain('"Spark: STUDIO"');
    expect(code).toContain('"Blocks: TOOLKIT"');
    expect(code).toContain('"loop": true');
    expect(code).toContain('display.destroy()');
  }
});

test('Astro scene and raster exports can share a page in either registration order', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await captureCopy(page);
  await page.getByRole('combobox', { name: 'Code format' }).click();
  await page.getByRole('option', { name: 'Astro', exact: true }).click();
  await frameButton(page, 'Copy code · 3 frames').click();
  const scene = await page.evaluate(() => window.copied);
  await frameButton(page, 'Open in playground — GitHub README banner').click();
  await frameButton(page, 'Copy code · 1 frame').click();
  const raster = await page.evaluate(() => window.copied);

  for (const snippets of [[scene, raster], [raster, scene]]) {
    const mounted = await page.evaluate(snippets => {
      const iframe = document.createElement('iframe');
      document.body.append(iframe);
      const { customElements, HTMLElement, document: doc } = iframe.contentWindow;
      const hosts = [];
      try {
        for (const snippet of snippets) {
          const frontmatter = snippet.split('---')[1];
          const design = new Function(frontmatter + '\nreturn design;')();
          const tag = snippet.match(/<(nanodes-[\w-]+) data-design=/)[1];
          const host = doc.createElement(tag);
          host.dataset.design = design;
          doc.body.append(host);
          hosts.push(host);
        }
        for (const snippet of snippets) {
          const register = snippet.slice(snippet.indexOf('if (!customElements.get('), snippet.indexOf('</script>'));
          const mount = (host, settings, input) => {
            const prepared = snippet.split('---')[1].includes('const frames =');
            if (!Array.isArray(input) || !input.every(frame => prepared ? 'ascii' in frame : 'nodes' in frame)) {
              throw new Error('Incorrect Astro design input');
            }
            host.textContent = prepared ? 'raster' : 'scene';
            return () => { host.textContent = ''; };
          };
          new Function('customElements', 'HTMLElement', 'mountDesign', register)(customElements, HTMLElement, mount);
        }
        const result = hosts.map(host => host.textContent);
        hosts.forEach(host => host.remove());
        return { result, cleaned: hosts.every(host => !host.textContent) };
      } finally {
        iframe.remove();
      }
    }, snippets);
    expect(mounted.result.sort()).toEqual(['raster', 'scene']);
    expect(mounted.cleaned).toBe(true);
  }
});

test('a pending clipboard write confirms only the design and format it copied', async ({ page }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: value => new Promise(resolve => {
        window.completeCopy = () => { window.copied = value; resolve(); };
      }),
    } });
  });
  const copy = frameButton(page, 'Copy code · 3 frames');
  const icon = copy.locator('.pg-copy-icon');
  const defaultIcon = await icon.innerHTML();
  await copy.click();
  await page.getByRole('combobox', { name: 'Code format' }).click();
  await page.getByRole('option', { name: 'React', exact: true }).click();
  await page.evaluate(() => window.completeCopy());
  const notice = page.locator('.pg-export-notice');
  await expect(notice).toHaveText('JavaScript copied for all 3 frames.');
  expect(await page.evaluate(() => window.copied)).toContain('export const destroy');
  expect(await icon.innerHTML()).toBe(defaultIcon);

  await copy.click();
  await page.getByRole('textbox', { name: 'Caption', exact: true }).fill('AFTER');
  await expect(glyph(page)).toHaveAccessibleName('Spark: AFTER. Next frame');
  await page.evaluate(() => window.completeCopy());
  await expect(notice).toHaveText('React copied for all 3 frames.');
  expect(await page.evaluate(() => window.copied)).toContain('"Spark: STUDIO"');
  expect(await icon.innerHTML()).toBe(defaultIcon);

  await copy.click();
  await page.evaluate(() => window.completeCopy());
  await expect(notice).toHaveText('React copied for all 3 frames.');
  const code = await page.evaluate(() => window.copied);
  expect(code).toContain('export default function NanodesDesign()');
  expect(code).toContain('"Spark: AFTER"');
  await expect.poll(() => icon.innerHTML()).not.toBe(defaultIcon);

  await frameButton(page, 'Frame 2: ATLAS').click();
  expect(await icon.innerHTML()).not.toBe(defaultIcon);
  await frameButton(page, 'Animation').click();
  await page.getByRole('switch', { name: 'Loop', exact: true }).uncheck();
  expect(await icon.innerHTML()).toBe(defaultIcon);
});

test('superseded clipboard writes cannot overwrite a newer copy result', async ({ page }) => {
  await page.evaluate(() => {
    window.pendingWrites = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: () => new Promise((resolve, reject) => window.pendingWrites.push({ resolve, reject })),
    } });
  });
  const copy = frameButton(page, 'Copy code · 3 frames');
  const format = page.getByRole('combobox', { name: 'Code format' });
  const notice = page.locator('.pg-export-notice');
  await copy.click();
  await format.click();
  await page.getByRole('option', { name: 'React', exact: true }).click();
  await copy.click();
  await page.evaluate(() => window.pendingWrites[1].resolve());
  await expect(notice).toHaveText('React copied for all 3 frames.');
  await expect(copy.locator('.pg-copy-icon')).toHaveAttribute('data-icon', 'check');
  await page.evaluate(() => window.pendingWrites[0].resolve());
  await expect(notice).toHaveText('React copied for all 3 frames.');
  await expect(copy.locator('.pg-copy-icon')).toHaveAttribute('data-icon', 'check');

  await copy.click();
  await copy.click();
  await page.evaluate(() => window.pendingWrites[3].resolve());
  await expect(copy.locator('.pg-copy-icon')).toHaveAttribute('data-icon', 'check');
  await page.evaluate(() => window.pendingWrites[2].reject(new Error('Older copy failed')));
  await expect(notice).toHaveText('React copied for all 3 frames.');
  await expect(copy.locator('.pg-copy-icon')).toHaveAttribute('data-icon', 'check');
});

test('the canvas PNG action explains the selection on hover and focus', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const dock = page.getByRole('group', { name: 'Playback controls' });
  const tip = page.getByRole('tooltip');
  const download = page.locator('.playground-main .glyph-surface .pg-download');
  await expect(download).toHaveCount(1);
  await expect(dock.getByRole('button')).toHaveCount(3);
  await download.hover();
  await expect(tip).toHaveText('Download frame 1 as PNG');
  await expect.poll(() =>
    download.evaluate(button => getComputedStyle(button, '::before').backgroundColor),
  ).toMatch(/\/\s*0\.[1-9]\d*\)|rgba\([^)]+,\s*0\.[1-9]\d*\)/);
  const hoverGeometry = await download.evaluate(button => {
    const hit = button.getBoundingClientRect();
    const pseudo = getComputedStyle(button, '::before');
    const tipRect = document.querySelector('.pg-download-tip').getBoundingClientRect();
    const inset = parseFloat(pseudo.top);
    return {
      hitWidth: hit.width,
      hitHeight: hit.height,
      visualHeight: hit.height - 2 * inset,
      tipHeight: tipRect.height,
      buttonBg: getComputedStyle(button).backgroundColor,
      radius: pseudo.borderRadius,
    };
  });
  expect(hoverGeometry.hitWidth).toBe(44);
  expect(hoverGeometry.hitHeight).toBe(44);
  expect(Math.abs(hoverGeometry.visualHeight - hoverGeometry.tipHeight)).toBeLessThanOrEqual(2);
  expect(hoverGeometry.buttonBg).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  expect(hoverGeometry.radius).toBe('6px');
  await page.mouse.move(0, 0);
  await expect(tip).toBeHidden();
  await frameButton(page, 'Frame 2: ATLAS').click();
  await expect(download).toHaveAccessibleName('Download frame 2 as PNG');
  await stage(page).getByRole('link').focus();
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
  await expect(download).toBeFocused();
  await expect(tip).toHaveText('Download frame 2 as PNG');
  await expect(tip).toBeInViewport({ ratio: 1 });
  await frameButton(page, 'Advanced').click();
  await page.getByRole('switch', { name: 'Branding badge' }).uncheck();
  await expect(stage(page).getByRole('link')).toHaveCount(0);
  await expect(download).toBeEnabled();
  await downloadPng(page, 2);
  await expect(counter(page)).toContainText('Frame 2 of 3');
});

test('inspector shadows follow the edges of the scrollable settings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const inspector = page.getByRole('complementary', { name: 'Inspector' });
  const sections = inspector.locator('.pg-inspector-sections');
  const shadows = () => inspector.evaluate(element =>
    ['::before', '::after'].map(edge => getComputedStyle(element, edge).opacity));

  await frameButton(page, 'Frame').click();
  await expect.poll(shadows).toEqual(['0', '0']);
  await frameButton(page, 'Advanced').click();
  await sections.evaluate(element => { element.scrollTop = 0; });
  await expect.poll(shadows).toEqual(['0', '1']);
  await sections.evaluate(element => { element.scrollTop = (element.scrollHeight - element.clientHeight) / 2; });
  await expect.poll(shadows).toEqual(['1', '1']);
  await sections.evaluate(element => { element.scrollTop = element.scrollHeight; });
  await expect.poll(shadows).toEqual(['1', '0']);
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await inspector.evaluate(element =>
    ['::before', '::after'].map(edge => getComputedStyle(element, edge).content))).toEqual(['none', 'none']);
});

test('Copy code is the final inspector action on desktop and mobile', async ({ page }) => {
  const inspector = page.getByRole('complementary', { name: 'Inspector' });
  const sections = inspector.locator('.pg-inspector-sections');
  const footer = inspector.locator('.pg-inspector-footer');
  const copy = footer.getByRole('button', { name: 'Copy code · 3 frames' });
  const format = footer.getByRole('combobox', { name: 'Code format' });

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('.playground-heading').getByRole('button')).toHaveCount(0);
  await expect(inspector.locator('.ui-section')).toHaveCount(4);
  const sectionTitles = await inspector.locator('.ui-section h3 button').evaluateAll(buttons =>
    buttons.map(button => [...button.childNodes].find(node => node.nodeType === Node.TEXT_NODE)?.textContent.trim()),
  );
  expect(sectionTitles).toEqual(['Frame', 'Animation', 'Appearance', 'Advanced']);
  await expect(copy).toHaveAttribute('aria-description', 'Copy JavaScript for the entire sequence and its settings.');
  const desktop = await page.evaluate(() => {
    const inspector = document.querySelector('.playground-form').getBoundingClientRect();
    const sections = document.querySelector('.pg-inspector-sections').getBoundingClientRect();
    const footer = document.querySelector('.pg-inspector-footer').getBoundingClientRect();
    const button = document.querySelector('.pg-copy-code').getBoundingClientRect();
    return {
      footerAtBottom: Math.abs(inspector.bottom - footer.bottom) < 1,
      footerAfterSections: footer.top >= sections.bottom,
      insetLeft: button.left - inspector.left,
      insetRight: inspector.right - button.right,
      visible: button.width > 0 && button.height >= 44,
    };
  });
  expect(desktop.footerAtBottom).toBe(true);
  expect(desktop.footerAfterSections).toBe(true);
  expect(desktop.insetLeft).toBeGreaterThanOrEqual(16);
  expect(desktop.insetRight).toBeGreaterThanOrEqual(16);
  expect(desktop.visible).toBe(true);

  await page.evaluate(() => document.fonts.ready);
  const formatGap = await format.evaluate(input => {
    const style = getComputedStyle(input);
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const chevron = input.parentElement.querySelector('.ui-select-chevron').getBoundingClientRect();
    const textEnd = input.getBoundingClientRect().left + parseFloat(style.borderLeftWidth)
      + parseFloat(style.paddingLeft) + ctx.measureText(input.value).width;
    return chevron.left - textEnd;
  });
  expect(formatGap).toBeGreaterThanOrEqual(4);
  expect(formatGap).toBeLessThanOrEqual(10);

  for (const width of [1440, 862, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await copy.scrollIntoViewIfNeeded();
    await expect(copy).toBeVisible();
    await expect(format).toBeVisible();
    await expect(footer.locator('.pg-copy-count')).toBeVisible();
    const button = await copy.boundingBox();
    const selector = await format.boundingBox();
    const fields = await sections.boundingBox();
    expect(selector.x).toBeGreaterThanOrEqual(button.x + button.width);
    expect(Math.abs(selector.y - button.y)).toBeLessThan(1);
    expect(selector.x + selector.width).toBeLessThanOrEqual(width);
    expect(selector.height).toBeGreaterThanOrEqual(44);
    expect(button.height).toBeGreaterThanOrEqual(44);
    expect(button.y).toBeGreaterThanOrEqual(fields.y + fields.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
