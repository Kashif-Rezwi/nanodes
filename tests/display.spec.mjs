import { test, expect } from '@playwright/test';

const landingPage = 'https://nanodes.vercel.app/';

async function mountDisplays(page, displays) {
  await page.goto('/tests/generation.html');
  await page.addStyleTag({ url: '/dist/styles.css' });
  await page.evaluate(async displays => {
    const { mountDisplay, prepareFrames, prepareImageFrames } = await import('/dist/index.js');
    const frames = {
      image: prepareImageFrames([
        { name: 'BOX', svg: 'M2 2H22V22H2Z', color: '#397adc' },
        { name: 'DIAMOND', svg: 'M12 1L23 12L12 23L1 12Z', color: '#a565d0' },
      ]),
      text: prepareFrames(['HI', 'GO'].map(text => ({
        label: text,
        nodes: [{ type: 'text', text }],
      })), { columns: 38 }),
    };
    const after = document.createElement('button');
    after.textContent = 'After displays';
    document.body.append(after);
    window.mounts = {};
    for (const { id, variant = 'image', width = 180, ...options } of displays) {
      const host = document.createElement('div');
      host.id = id;
      host.style.width = width + 'px';
      after.before(host);
      const mount = () => mountDisplay(host, frames[variant], {
        variant, autoplay: false, transition: 'none', ...options,
      });
      window.mounts[id] = { mount, display: mount() };
    }
  }, displays);
}

function badge(scope) {
  return scope.getByRole('link', { name: 'Explore Nanodes', exact: true });
}

async function expectNewTab(page, activate) {
  const [tab] = await Promise.all([page.waitForEvent('popup'), activate()]);
  await expect(tab).toHaveURL(landingPage);
  expect(await tab.evaluate(() => window.opener === null)).toBe(true);
  await tab.close();
}

test('branding is per mount, follows the glyph in tab order, and is cleaned up', async ({ page }) => {
  await mountDisplays(page, [
    { id: 'image' },
    { id: 'unbranded', branding: false },
    { id: 'text', variant: 'text', advanceOnClick: false },
  ]);
  const image = page.locator('#image');
  const unbranded = page.locator('#unbranded');
  const text = page.locator('#text');
  const imageGlyph = image.getByRole('button', { name: /BOX/ });
  const unbrandedGlyph = unbranded.getByRole('button', { name: /BOX/ });
  await expect(badge(image)).toHaveCount(1);
  await expect(badge(image)).toHaveAccessibleDescription('Opens in a new tab');
  await expect(badge(image)).toHaveAttribute('href', landingPage);
  await expect(badge(image)).toHaveAttribute('target', '_blank');
  await expect(badge(image)).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(badge(unbranded)).toHaveCount(0);
  await expect(badge(text)).toHaveCount(1);
  await expect(text.getByRole('img', { name: 'HI' })).toHaveCount(1);
  expect(await badge(image).evaluate(link => link.previousElementSibling?.getAttribute('role'))).toBe('button');
  expect(await badge(text).evaluate(link => link.previousElementSibling?.getAttribute('role'))).toBe('img');

  await page.keyboard.press('Tab');
  await expect(imageGlyph).toBeFocused();
  await expect(imageGlyph).toHaveCSS('outline-style', 'solid');
  for (const target of [badge(image), unbrandedGlyph, badge(text), page.getByRole('button', { name: 'After displays' })]) {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
  }
  await unbrandedGlyph.press('Enter');
  await expect(unbranded.getByRole('button', { name: /DIAMOND/ })).toBeFocused();

  await page.evaluate(() => {
    window.mounts.image.display.destroy();
    window.mounts.image.display.destroy();
  });
  await expect(image.locator('.nanodes-display')).toHaveCount(0);
  await expect(badge(text)).toHaveCount(1);
  await page.evaluate(() => { window.mounts.image.display = window.mounts.image.mount(); });
  await expect(badge(image)).toHaveCount(1);
  await expect(badge(unbranded)).toHaveCount(0);
});

test('mouse and keyboard activation separate glyph selection from badge navigation', async ({ page, context }) => {
  await context.route(landingPage, route => route.fulfill({ body: 'Nanodes' }));
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 60_000);
  await mountDisplays(page, [{ id: 'display', interval: 100 }]);
  const display = page.locator('#display');
  const glyph = display.getByRole('button');
  await glyph.click();
  await expect(glyph).toHaveAccessibleName(/DIAMOND/);
  await glyph.press('Enter');
  await expect(glyph).toHaveAccessibleName(/BOX/);
  await glyph.press('Space');
  await expect(glyph).toHaveAccessibleName(/DIAMOND/);
  await badge(display).hover();
  await expectNewTab(page, () => badge(display).getByText('Explore', { exact: true }).click());
  await expect(glyph).toHaveAccessibleName(/DIAMOND/);
  await page.clock.runFor(300);
  await expect(glyph).toHaveAccessibleName(/DIAMOND/);

  await page.mouse.move(300, 25);
  await page.evaluate(() => window.mounts.display.display.play());
  await page.clock.runFor(100);
  await expect(glyph).toHaveAccessibleName(/BOX/);
  await expectNewTab(page, () => badge(display).press('Enter'));
  await expect(glyph).toHaveAccessibleName(/BOX/);
  await page.clock.runFor(100);
  await expect(glyph).toHaveAccessibleName(/DIAMOND/);
});

test.describe('touch input', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 667 } });

  test('a single tap advances the glyph or opens the badge link', async ({ page, context }) => {
    await context.route(landingPage, route => route.fulfill({ body: 'Nanodes' }));
    await mountDisplays(page, [{ id: 'display' }]);
    const display = page.locator('#display');
    const glyph = display.getByRole('button');
    await glyph.tap();
    await expect(glyph).toHaveAccessibleName(/DIAMOND/);
    await expect(badge(display).locator('.nanodes-branding-label')).toBeHidden();
    await expectNewTab(page, () => badge(display).tap());
    await expect(glyph).toHaveAccessibleName(/DIAMOND/);
  });
});

for (const colorScheme of ['light', 'dark']) {
  test(`badge states fit narrow image and text displays in ${colorScheme} mode`, async ({ page }) => {
    await mountDisplays(page, [
      { id: 'image' },
      { id: 'image-without', branding: false },
      { id: 'text', variant: 'text' },
      { id: 'text-without', variant: 'text', branding: false },
    ]);
    await page.evaluate(scheme => { document.documentElement.style.colorScheme = scheme; }, colorScheme);

    for (const variant of ['image', 'text']) {
      const display = page.locator('#' + variant);
      const without = page.locator('#' + variant + '-without');
      const link = badge(display);
      const mark = link.locator('.nanodes-branding-mark');
      const label = link.getByText('Explore', { exact: true });
      const arrow = label.locator('svg');
      const bounds = await display.locator('.nanodes-display').boundingBox();
      expect(bounds.height).toBe((await without.locator('.nanodes-display').boundingBox()).height);
      expect(await display.locator('pre').textContent()).toBe(await without.locator('pre').textContent());
      await expect(link).toHaveCSS('position', 'absolute');
      await expect(link).toHaveCSS('cursor', 'pointer');
      await expect(mark).toBeVisible();
      await expect(label).toBeHidden();
      await expect(arrow).toBeHidden();
      const restingBackground = await link.evaluate(element => getComputedStyle(element, '::before').backgroundColor);
      const restingMark = await mark.boundingBox();

      const linkBounds = await link.boundingBox();
      const rightInset = Math.min(26, Math.max(0, bounds.width - 100));
      const bottomInset = Math.min(26, Math.max(0, bounds.height - 44));
      expect(linkBounds.width).toBe(44);
      if (variant === 'image') {
        // WebKit loses the glow's flex centering if it lives inside the glyph grid.
        await expect(display.locator('.nanodes-display > .nanodes-ambient-glow')).toHaveCount(1);
        expect(linkBounds.height).toBe(44);
      }
      expect(bounds.x + bounds.width - linkBounds.x - linkBounds.width).toBeCloseTo(rightInset);
      expect(bounds.y + bounds.height - linkBounds.y - linkBounds.height).toBeCloseTo(bottomInset);
      await link.hover();
      await expect(link).toHaveCSS('width', '100px');
      await expect(link).toHaveCSS('border-top-width', '0px');
      const hoverBackground = await link.evaluate(element => getComputedStyle(element, '::before').backgroundColor);
      expect(hoverBackground).not.toBe(restingBackground);
      await expect(mark).toHaveCSS('fill', colorScheme === 'light' ? 'rgb(116, 97, 182)' : 'rgb(197, 186, 255)');
      await expect(arrow).toBeVisible();
      expect(await mark.boundingBox()).toEqual(restingMark);
      const expandedBounds = await link.boundingBox();
      const labelBounds = await label.boundingBox();
      const arrowBounds = await arrow.boundingBox();
      const markBounds = await mark.locator('path').boundingBox();
      expect(expandedBounds.x).toBeGreaterThanOrEqual(bounds.x);
      expect(bounds.x + bounds.width - expandedBounds.x - expandedBounds.width).toBeCloseTo(rightInset);
      expect(labelBounds.x - expandedBounds.x).toBeCloseTo(8);
      expect(expandedBounds.x + expandedBounds.width - markBounds.x - markBounds.width).toBeCloseTo(8, 0);
      expect(markBounds.y + markBounds.height / 2).toBeCloseTo(arrowBounds.y + arrowBounds.height / 2, 0);
      expect(labelBounds.x + labelBounds.width).toBeLessThan(restingMark.x);
      expect(labelBounds.y).toBeGreaterThanOrEqual(expandedBounds.y);
      expect(labelBounds.y + labelBounds.height).toBeLessThanOrEqual(expandedBounds.y + expandedBounds.height);
      await label.hover();
      await expect(link).toHaveCSS('width', '100px');

      await page.mouse.move(300, 25);
      await expect(link).toHaveCSS('width', '44px');
      await expect(label).toBeHidden();
      await display.getByRole('button').focus();
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await expect(arrow).toBeVisible();
      await expect(link).toHaveCSS('width', '100px');
      await expect(link).toHaveCSS('outline-style', 'none');
      const focusBackground = await link.evaluate(element => getComputedStyle(element, '::before').backgroundColor);
      expect(focusBackground).not.toBe(restingBackground);
      expect(focusBackground).not.toBe(hoverBackground);
      await expect(display.locator('.nanodes-display')).toHaveJSProperty('offsetHeight', Math.round(bounds.height));
    }
  });
}
