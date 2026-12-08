import { expect, test, type Page } from '@playwright/test';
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

const READABLE_PX = 11;
const smallestText = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((lines) => Math.min(...lines.map((line) => parseFloat(getComputedStyle(line).fontSize))));

const readablePaper = [
  [1440, ['.hero .page .line', '.tablet .line', '.a4 .line']],
  [1024, ['.hero .page .line', '.tablet .line', '.a4 .line']],
  [390, ['.hero .page .line', '.tablet .line']],
] as const;

for (const [width, selectors] of readablePaper) {
  test(`at ${width} the paper in the hero and the worksheet-in-use strip reads at 11px or more`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    for (const selector of selectors) expect(await smallestText(page, selector), selector).toBeGreaterThanOrEqual(READABLE_PX);
  });
}

for (const width of [1024, 1366, 1400, 1440, 1920]) {
  test(`at ${width} the headline sits on two lines`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const headline = page.getByRole('heading', { level: 1 });
    const lines = await headline.evaluate((h1) => Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)));
    expect(lines).toBe(2);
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

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('a primary button changes only its colours on hover', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const button = page.getByRole('main').getByRole('link', { name: 'Make a worksheet' }).first();
    await finishTransitions(page);

    await button.hover();
    await finishTransitions(page);

    const shadow = await button.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow.split(/,(?![^(]*\))/).filter((layer) => !layer.includes('inset'))).toEqual([]);
  });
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

  test('outlines its call to action again beside the closing one', async ({ page }) => {
    const navCta = page.getByRole('navigation').getByRole('link', { name: 'Make a worksheet' });
    const finalCta = page.getByRole('main').getByRole('link', { name: 'Make a worksheet' }).last();

    await finalCta.scrollIntoViewIfNeeded();
    await expect(finalCta).toBeInViewport();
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

test.describe('the FAQ', () => {
  const question = (page: Page) => page.locator('details').filter({ hasText: 'Is it free?' });
  const answer = (page: Page) => page.getByText('Yes. Margin is free and open source');

  test('opens and closes with Enter, Space and a click', async ({ page }) => {
    await page.goto('/');
    const summary = question(page).locator('summary');

    for (const toggle of [() => summary.press('Enter'), () => summary.press(' '), () => summary.click()]) {
      await toggle();
      await finishTransitions(page);
      await expect(question(page)).toHaveAttribute('open');
      await expect(answer(page)).toBeVisible();
      await toggle();
      await finishTransitions(page);
      await expect(question(page)).not.toHaveAttribute('open');
      await expect(answer(page)).toBeHidden();
    }
  });

  test('grows smoothly as it opens', async ({ page }) => {
    await page.goto('/');
    const details = question(page);
    await details.scrollIntoViewIfNeeded();
    const closed = await details.evaluate((el) => el.getBoundingClientRect().height);

    const partway = await details.evaluate(async (el) => {
      el.querySelector('summary')!.click();
      await new Promise((resolve) => setTimeout(resolve, 80));
      return el.getBoundingClientRect().height;
    });
    await finishTransitions(page);
    const open = await details.evaluate((el) => el.getBoundingClientRect().height);

    expect(partway).toBeGreaterThan(closed);
    expect(partway).toBeLessThan(open);
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('opens at once', async ({ page }) => {
      await page.goto('/');
      const details = question(page);

      const opened = await details.evaluate((el) => {
        el.querySelector('summary')!.click();
        const answerAnimations = el.querySelector('p')!.getAnimations().length;
        return { open: (el as HTMLDetailsElement).open, animations: el.getAnimations().length + answerAnimations, style: el.style.height };
      });

      expect(opened).toEqual({ open: true, animations: 0, style: '' });
      await expect(answer(page)).toBeVisible();
    });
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

test('on a phone the worksheet-in-use frames stack, each the width of the page', async ({ page }) => {
  const PHONE_WIDTH = 375;
  const MIN_FRAME_WIDTH = 280;
  await page.setViewportSize({ width: PHONE_WIDTH, height: 740 });
  await page.goto('/');
  const tablet = page.getByRole('figure', { name: 'On a tablet' });
  const a4 = page.getByRole('figure', { name: 'Printed on A4' });
  await tablet.scrollIntoViewIfNeeded();
  await finishTransitions(page);

  const above = (await tablet.boundingBox())!;
  const below = (await a4.boundingBox())!;
  expect(above.y + above.height).toBeLessThanOrEqual(below.y);
  for (const frame of [above, below]) {
    expect(frame.width).toBeGreaterThanOrEqual(MIN_FRAME_WIDTH);
    expect(frame.x + frame.width).toBeLessThanOrEqual(PHONE_WIDTH);
  }
});
