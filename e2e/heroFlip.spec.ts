import { expect, type Page, test } from '@playwright/test';

const FLIP_EVERY_MS = 5200;

async function stopClockBeforeLoading(page: Page) {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
}

async function openPhoneLayout(page: Page, width = 390) {
  await stopClockBeforeLoading(page);
  await page.setViewportSize({ width, height: 500 });
  await page.goto('/');
}

async function expectView(page: Page, view: 'Source PDF' | 'Worksheet') {
  for (const name of ['Source PDF', 'Worksheet']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', String(name === view));
  }
}

async function expectViewToStay(page: Page, view: 'Source PDF' | 'Worksheet') {
  for (let round = 0; round < 5; round++) {
    await page.clock.runFor(FLIP_EVERY_MS);
    await expectView(page, view);
  }
}

const pickView = (page: Page, view: 'Source PDF' | 'Worksheet') => page.getByRole('button', { name: view, exact: true }).click();

const reportWhatIsOnScreen = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const observer = new IntersectionObserver(() => {
          observer.disconnect();
          resolve();
        });
        observer.observe(document.body);
      }),
  );

async function scrollPictureIntoView(page: Page, fraction: number) {
  await page.locator('.hero .frame').evaluate((picture, shown) => {
    const { top, height } = picture.getBoundingClientRect();
    scrollBy({ top: top + height * shown - innerHeight, behavior: 'instant' });
  }, fraction);
  await reportWhatIsOnScreen(page);
}

async function scrollPictureAway(page: Page) {
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await reportWhatIsOnScreen(page);
}

for (const width of [390, 832]) {
  test(`at ${width} the picture becomes the Worksheet once, 2,800ms after half of it is on screen`, async ({ page }) => {
    await openPhoneLayout(page, width);

    await scrollPictureIntoView(page, 0.45);
    await expectViewToStay(page, 'Source PDF');

    await scrollPictureIntoView(page, 0.55);
    await page.clock.runFor(1000);
    await scrollPictureAway(page);
    await scrollPictureIntoView(page, 0.55);
    await scrollPictureAway(page);
    await page.clock.runFor(1799);
    await expectView(page, 'Source PDF');
    await page.clock.runFor(1);
    await expectView(page, 'Worksheet');

    await expectViewToStay(page, 'Worksheet');
  });
}

test('a browser that cannot report what is on screen starts the wait when the page loads', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, 'IntersectionObserver'));
  await openPhoneLayout(page);

  await page.clock.runFor(2799);
  await expectView(page, 'Source PDF');
  await page.clock.runFor(1);
  await expectView(page, 'Worksheet');
  await expectViewToStay(page, 'Worksheet');
});

test('using the toggle before the picture is on screen keeps it from changing by itself', async ({ page }) => {
  await openPhoneLayout(page);
  await pickView(page, 'Worksheet');
  await expectView(page, 'Worksheet');
  await pickView(page, 'Source PDF');

  await scrollPictureIntoView(page, 0.55);
  await expectViewToStay(page, 'Source PDF');
});

test('using the toggle during the wait keeps the picture from changing by itself', async ({ page }) => {
  await openPhoneLayout(page);
  await scrollPictureIntoView(page, 0.55);
  await page.clock.runFor(2000);
  await pickView(page, 'Source PDF');

  await expectViewToStay(page, 'Source PDF');
});

test('the toggle still works both ways after the picture has changed', async ({ page }) => {
  await openPhoneLayout(page);
  await scrollPictureIntoView(page, 0.55);
  await page.clock.runFor(2800);
  await expectView(page, 'Worksheet');

  await pickView(page, 'Source PDF');
  await expectViewToStay(page, 'Source PDF');
  await pickView(page, 'Worksheet');
  await expectViewToStay(page, 'Worksheet');
});

for (const width of [833, 1440]) {
  test(`at ${width} the picture keeps changing from page load, first after 2,800ms, then every 5,200ms`, async ({ page }) => {
    await stopClockBeforeLoading(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await scrollPictureAway(page);

    await page.clock.runFor(2799);
    await expectView(page, 'Source PDF');
    await page.clock.runFor(1);
    await expectView(page, 'Worksheet');
    for (const [before, after] of [
      ['Worksheet', 'Source PDF'],
      ['Source PDF', 'Worksheet'],
    ] as const) {
      await page.clock.runFor(FLIP_EVERY_MS - 1);
      await expectView(page, before);
      await page.clock.runFor(1);
      await expectView(page, after);
    }
  });
}

test.describe('when the window crosses 832px', () => {
  async function resizeTo(page: Page, width: number) {
    await page.setViewportSize({ width, height: 500 });
    await reportWhatIsOnScreen(page);
  }

  test('a Source PDF carried into the phone layout changes once, after it is on screen', async ({ page }) => {
    await openPhoneLayout(page, 833);
    await page.clock.runFor(2000);
    await resizeTo(page, 832);
    await scrollPictureAway(page);
    await expectViewToStay(page, 'Source PDF');

    await scrollPictureIntoView(page, 0.55);
    await page.clock.runFor(2799);
    await expectView(page, 'Source PDF');
    await page.clock.runFor(1);
    await expectView(page, 'Worksheet');
    await expectViewToStay(page, 'Worksheet');
  });

  test('a Worksheet carried into the phone layout stays', async ({ page }) => {
    await openPhoneLayout(page, 833);
    await page.clock.runFor(2800);
    await resizeTo(page, 832);
    await scrollPictureIntoView(page, 0.55);

    await expectViewToStay(page, 'Worksheet');
  });

  test('a Worksheet carried into the wide layout is shown first, then keeps changing', async ({ page }) => {
    await openPhoneLayout(page, 832);
    await scrollPictureIntoView(page, 0.55);
    await page.clock.runFor(2800);
    await resizeTo(page, 833);
    await expectView(page, 'Worksheet');

    await page.clock.runFor(2800);
    await expectView(page, 'Source PDF');
    await page.clock.runFor(FLIP_EVERY_MS);
    await expectView(page, 'Worksheet');
  });

  test('a choice made with the toggle stands', async ({ page }) => {
    await openPhoneLayout(page, 832);
    await pickView(page, 'Source PDF');
    await resizeTo(page, 833);
    await expectViewToStay(page, 'Source PDF');

    await resizeTo(page, 832);
    await scrollPictureIntoView(page, 0.55);
    await expectViewToStay(page, 'Source PDF');
  });
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the phone layout shows the Worksheet from the start and it stays', async ({ page }) => {
    await openPhoneLayout(page);
    await expectView(page, 'Worksheet');

    await scrollPictureIntoView(page, 0.55);
    await expectViewToStay(page, 'Worksheet');
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  });
});
