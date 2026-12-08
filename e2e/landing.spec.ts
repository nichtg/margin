import { expect, test } from '@playwright/test';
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

  const ctas = page.locator('a[href="/app"]');
  await expect(ctas).toHaveCount(3);
  for (const cta of await ctas.all()) await expect(cta).toHaveAccessibleName('Make a worksheet');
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

test('a primary button fades its colour on hover and stays still', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const button = page.getByRole('main').getByRole('link', { name: 'Make a worksheet' }).first();
  const redChannel = () => button.evaluate((el) => Number(/\d+/.exec(getComputedStyle(el).backgroundColor)![0]));
  await finishTransitions(page);
  const resting = await button.boundingBox();
  const restingRed = await redChannel();

  await button.hover();
  await page.waitForTimeout(60);
  const midway = await redChannel();
  await finishTransitions(page);

  expect(midway).toBeLessThan(restingRed);
  expect(midway).toBeGreaterThan(await redChannel());
  expect(await button.boundingBox()).toEqual(resting);
});

test('nothing on the landing page casts a shadow at rest', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await settleLanding(page);
  await page.mouse.move(0, 0);
  await finishTransitions(page);

  const shadowed = await page.locator('.landing').evaluate((landing) =>
    [landing, ...landing.querySelectorAll('*')]
      .filter((el) => {
        const shadow = getComputedStyle(el).boxShadow;
        return shadow !== 'none' && shadow.split(/,(?![^(]*\))/).some((layer) => !layer.includes('inset'));
      })
      .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`),
  );
  expect(shadowed).toEqual([]);
});

test.describe('at 4x zoom', () => {
  test.use({ deviceScaleFactor: 4 });

  test('the M sits on the centre of its mark', async ({ page }) => {
    const ZOOM = 4;
    const TOLERANCE_PX = 0.5;
    const CREAM_INK_GREEN = 128;
    await page.goto('/');
    const mark = page.locator('.mark');
    await page.evaluate(() => document.fonts.ready);
    await finishTransitions(page);
    await mark.evaluate((el) => (el.style.borderRadius = '0'));
    const shot = (await mark.screenshot({ animations: 'disabled' })).toString('base64');

    const offset = await page.evaluate(async ({ png, inkFrom }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const { data, width, height } = context.getImageData(0, 0, image.width, image.height);
      let [left, right, top, bottom] = [width, -1, height, -1];
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (data[(y * width + x) * 4 + 1] < inkFrom) continue;
          left = Math.min(left, x);
          right = Math.max(right, x + 1);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y + 1);
        }
      }
      return { x: (left + right) / 2 - width / 2, y: (top + bottom) / 2 - height / 2 };
    }, { png: shot, inkFrom: CREAM_INK_GREEN });

    expect(Math.abs(offset.x) / ZOOM).toBeLessThanOrEqual(TOLERANCE_PX);
    expect(Math.abs(offset.y) / ZOOM).toBeLessThanOrEqual(TOLERANCE_PX);
  });
});

test.describe('the nav', () => {
  const NAV_HEIGHT_PX = 72;
  const TRANSPARENT = 'rgba(0, 0, 0, 0)';

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
  });

  test('outlines its call to action beside the hero, and makes it solid once the hero has scrolled away', async ({ page }) => {
    const navCta = page.getByRole('navigation').getByRole('link', { name: 'Make a worksheet' });
    const heroCta = page.getByRole('main').getByRole('link', { name: 'Make a worksheet' }).first();
    await finishTransitions(page);
    await expect(navCta).toHaveCSS('background-color', TRANSPARENT);
    const solid = await heroCta.evaluate((el) => getComputedStyle(el).backgroundColor);

    await page.mouse.wheel(0, 900);
    await expect(heroCta).not.toBeInViewport();
    await finishTransitions(page);
    await expect(navCta).toHaveCSS('background-color', solid);

    await page.mouse.wheel(0, -2000);
    await expect(heroCta).toBeInViewport();
    await finishTransitions(page);
    await expect(navCta).toHaveCSS('background-color', TRANSPARENT);
  });

  for (const name of ['Features', 'How it works', 'FAQ']) {
    test(`the ${name} link lands with its section fully below the nav`, async ({ page }) => {
      await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
      await finishTransitions(page);
      const target = page.locator(await page.evaluate(() => location.hash));
      const top = await target.evaluate((el) => el.getBoundingClientRect().top);
      expect(top).toBeGreaterThanOrEqual(NAV_HEIGHT_PX);
      await expect(target).toBeInViewport();
    });
  }

  test('starts with a skip link that moves focus to the main content', async ({ page }) => {
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });
});

test('How it works comes straight after the hero, and its anchor lands on it', async ({ page }) => {
  await page.goto('/#how-it-works');
  const howItWorks = page.getByRole('region', { name: 'How it works' });

  const afterHero = await page
    .getByRole('main')
    .evaluate((main) => main.querySelector('#top')?.nextElementSibling?.getAttribute('aria-labelledby'));
  expect(afterHero).toBe(await howItWorks.getAttribute('aria-labelledby'));
  await expect(howItWorks.getByRole('heading', { name: 'How it works' })).toBeInViewport();
});
