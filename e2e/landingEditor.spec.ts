import { expect, type Page, test } from '@playwright/test';

const editorAnimations = (page: Page) =>
  page.locator('#editor').evaluate((editor) =>
    document
      .getAnimations()
      .filter((a) => a.effect instanceof KeyframeEffect && editor.contains(a.effect.target))
      .map((a) => ({ playState: a.playState, iterations: a.effect!.getComputedTiming().iterations })),
  );

const running = async (page: Page) => (await editorAnimations(page)).filter((a) => a.playState === 'running').length;

async function playsOutAndRests(page: Page): Promise<void> {
  await page.locator('#editor .demo').scrollIntoViewIfNeeded();
  await expect.poll(() => running(page)).toBeGreaterThan(0);
  expect((await editorAnimations(page)).filter((a) => a.iterations === Infinity)).toEqual([]);
  await expect.poll(() => running(page), { timeout: 40_000 }).toBe(0);
  await expect(page.locator('#editor .merged')).toHaveCSS('opacity', '1');
}

test('the editor demo plays a few runs each time it comes into view, then rests on the edit', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await playsOutAndRests(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await playsOutAndRests(page);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the editor demo shows the edit, still', async ({ page }) => {
    await page.goto('/');
    await page.locator('#editor .demo').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    expect(await editorAnimations(page)).toEqual([]);
    await expect(page.locator('#editor .merged')).toHaveCSS('opacity', '1');
  });
});

for (const width of [375, 820, 1440]) {
  test(`no editor demo text is below 11px at ${width}px`, async ({ page }) => {
    const MIN_TEXT_PX = 11;
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    const sizes = await page.locator('#editor .demo').evaluate((demo) =>
      [...demo.querySelectorAll('*')]
        .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()))
        .map((el) => ({ text: el.textContent!.trim(), px: parseFloat(getComputedStyle(el).fontSize) })),
    );
    expect(sizes.length).toBeGreaterThan(0);
    expect(sizes.filter((s) => s.px < MIN_TEXT_PX - 0.01)).toEqual([]);
  });
}

test('the drag handle crosses no line of text while lines are left out', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('#editor .demo').scrollIntoViewIfNeeded();
  await expect.poll(() => running(page)).toBeGreaterThan(0);

  const crossed = await page.locator('#editor .demo').evaluate((demo) => {
    const LEFT_OUT_MS = 1200;
    const HANDLE_PX = 2;
    for (const a of document.getAnimations()) {
      if (!(a.effect instanceof KeyframeEffect && demo.contains(a.effect.target))) continue;
      a.pause();
      a.currentTime = LEFT_OUT_MS;
    }
    const handle = demo.querySelector('.handle')!.getBoundingClientRect();
    return [...demo.querySelectorAll('.q1 .line')]
      .map((line) => line.getBoundingClientRect())
      .filter((line) => line.top < handle.top + HANDLE_PX && line.bottom > handle.top).length;
  });
  expect(crossed).toBe(0);
});
