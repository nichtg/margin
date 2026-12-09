import { expect, type Locator, type Page, test } from '@playwright/test';
import { expectNoAxeViolations, finishTransitions, settleLanding } from './support';

const widths = [
  ['phone', 375, 740],
  ['tablet', 820, 1180],
  ['desktop', 1440, 900],
] as const;

for (const [name, width, height] of widths) {
  test(`the landing page reads well and passes axe on a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Room to think, under every question.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await settleLanding(page);
    await expectNoAxeViolations(page);
  });
}

test('every call to action opens the tool', async ({ page, baseURL }) => {
  await page.goto('/');

  const ctas = page.getByRole('link', { name: 'Make a worksheet' });
  await expect(ctas).toHaveCount(3);
  for (const href of await ctas.evaluateAll((links) => links.map((a) => a.getAttribute('href')))) expect(href).toBe('/app');
  await expect(page.locator('input[type=file]')).toHaveCount(0);

  await ctas.first().click();
  await expect(page).toHaveURL(`${baseURL}/app`);
});

test('the before/after can be switched by hand', async ({ page }) => {
  await page.goto('/');
  const source = page.getByRole('button', { name: 'Source PDF' });
  const worksheet = page.getByRole('button', { name: 'Worksheet' });

  await source.click();
  await expect(source).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(5000);
  await expect(source).toHaveAttribute('aria-pressed', 'true');
  await worksheet.click();
  await expect(worksheet).toHaveAttribute('aria-pressed', 'true');
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the worksheet, still, and runs no animations', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('button', { name: 'Worksheet' })).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(5000);
    await expect(page.getByRole('button', { name: 'Worksheet' })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#editor').scrollIntoViewIfNeeded();
    await finishTransitions(page);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    expect(running).toBe(0);
  });
});

test('a link to a section of the landing page stays on it', async ({ page, baseURL }) => {
  await page.goto('/#how-it-works');

  await expect(page).toHaveURL(`${baseURL}/#how-it-works`);
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Make a worksheet' })).toHaveAttribute('href', '/app');
});

test.describe('the frame', () => {
  const navCta = (page: Page) => page.getByRole('navigation').getByRole('link', { name: 'Make a worksheet' });
  const fill = (link: Locator) => link.evaluate((a) => getComputedStyle(a).backgroundColor);
  const transparent = 'rgba(0, 0, 0, 0)';

  test("the nav call to action is an outline beside the hero's button and turns solid once it scrolls away", async ({ page }) => {
    await page.goto('/');
    const cta = navCta(page);
    await expect.poll(() => fill(cta)).toBe(transparent);

    await page.locator('#how').scrollIntoViewIfNeeded();
    await expect(page.locator('#hero-cta')).not.toBeInViewport();
    await expect.poll(() => fill(cta)).toBe('rgb(42, 38, 32)');

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => fill(cta)).toBe(transparent);
  });

  test('says "Make one" in the nav on the narrowest screens, still named "Make a worksheet"', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await expect(navCta(page)).toBeVisible();
    const shown = await navCta(page).evaluate((a) =>
      [...a.childNodes]
        .filter((node) => !(node instanceof Element) || node.getBoundingClientRect().width > 1)
        .map((node) => node.textContent?.trim())
        .join(' '),
    );
    expect(shown).toBe('Make one');
  });

  test('hovering a primary button leaves it where it was', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('#hero-cta');
    await settleLanding(page);
    await button.scrollIntoViewIfNeeded();
    const before = await button.boundingBox();
    await button.hover();
    await finishTransitions(page);
    expect(await button.boundingBox()).toEqual(before);
    expect(await button.evaluate((a) => getComputedStyle(a).backgroundColor)).toBe('rgb(17, 15, 12)');
  });

  test.describe('at 4x', () => {
    test.use({ deviceScaleFactor: 4 });

    test('centres the ink of the "M" on its tile', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const tile = page.locator('.brand [aria-hidden="true"]').first();
      await expect(tile).toHaveText('M');
      const box = (await tile.boundingBox())!;
      expect([box.width, box.height]).toEqual([32, 32]);
      const inset = 6;
      const png = await page.screenshot({
        clip: { x: box.x + inset, y: box.y + inset, width: box.width - 2 * inset, height: box.height - 2 * inset },
      });
      const ink = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const pen = canvas.getContext('2d')!;
        pen.drawImage(image, 0, 0);
        const { data: px, width, height } = pen.getImageData(0, 0, image.width, image.height);
        let [left, top, right, bottom] = [width, height, 0, 0];
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++)
            if (px[(y * width + x) * 4] > 128) {
              left = Math.min(left, x);
              right = Math.max(right, x + 1);
              top = Math.min(top, y);
              bottom = Math.max(bottom, y + 1);
            }
        return { x: (left + right) / 2 / 4, y: (top + bottom) / 2 / 4, size: width / 4 };
      }, png.toString('base64'));
      expect(Math.abs(ink.x - ink.size / 2)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(ink.y - ink.size / 2)).toBeLessThanOrEqual(0.5);
    });
  });
});
