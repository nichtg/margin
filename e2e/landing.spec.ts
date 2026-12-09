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

test('every call to action opens the tool', async ({ page, baseURL }) => {
  await page.goto('/');

  const ctas = page.getByRole('link', { name: /Make a worksheet|Open Margin/ });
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

test('the desk sets a note beside each page on a desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const desk = page.locator('#ready');
  await desk.scrollIntoViewIfNeeded();

  const drawing = desk.locator('svg').first();
  await expect(drawing).toHaveAttribute('aria-hidden', 'true');
  const scene = (await drawing.boundingBox())!;
  const paperNote = (await desk.getByText('Printed on A4', { exact: true }).boundingBox())!;
  const tabletNote = (await desk.getByText('On a tablet', { exact: true }).boundingBox())!;

  expect(paperNote.x + paperNote.width).toBeLessThanOrEqual(scene.x);
  expect(tabletNote.x).toBeGreaterThanOrEqual(scene.x + scene.width);
  for (const note of [paperNote, tabletNote]) {
    expect(note.y).toBeGreaterThan(scene.y);
    expect(note.y).toBeLessThan(scene.y + scene.height / 2);
  }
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
  await expect(page.getByRole('link', { name: 'Open Margin' })).toHaveAttribute('href', '/app');
});

test.describe('the editor section', () => {
  const editorDemo = (page: Page) => page.locator('#editor [aria-hidden="true"]').filter({ hasText: '(a) and (b) merged' });
  const runningInDemo = (page: Page) =>
    editorDemo(page).evaluate((demo) =>
      document
        .getAnimations()
        .filter((a) => a.effect instanceof KeyframeEffect && a.effect.target && demo.contains(a.effect.target))
        .map((a) => ({ playState: a.playState, iterations: a.effect!.getComputedTiming().iterations })),
    );

  async function playsThenRestsOnTheEdit(page: Page): Promise<void> {
    await editorDemo(page).scrollIntoViewIfNeeded();
    await expect.poll(async () => (await runningInDemo(page)).filter((a) => a.playState === 'running').length).toBeGreaterThan(0);
    for (const { iterations } of await runningInDemo(page)) expect(iterations).toBeGreaterThanOrEqual(2);
    for (const { iterations } of await runningInDemo(page)) expect(iterations).toBeLessThanOrEqual(3);
    await expect
      .poll(async () => (await runningInDemo(page)).filter((a) => a.playState === 'running').length, { timeout: 40_000 })
      .toBe(0);
    await expect(page.getByText('(a) and (b) merged')).toHaveCSS('opacity', '1');
  }

  for (const width of [320, 1440]) {
    test(`fits its heading on one line at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const heading = page.getByRole('region', { name: 'Wrong split? Fix it.' }).getByRole('heading', { level: 2 });

      const { height, lineHeight } = await heading.evaluate((h) => ({
        height: h.getBoundingClientRect().height,
        lineHeight: parseFloat(getComputedStyle(h).lineHeight),
      }));
      expect(height).toBeLessThan(lineHeight * 1.5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test('plays its demo a few times each time it comes into view, then rests on the edit', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await playsThenRestsOnTheEdit(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await playsThenRestsOnTheEdit(page);
  });

  for (const width of [375, 820, 1440]) {
    test(`shows no demo text below 11px at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');

      const sizes = await editorDemo(page).evaluate((demo) =>
        [...demo.querySelectorAll('*')]
          .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()))
          .map((el) => ({ text: el.textContent!.trim(), px: parseFloat(getComputedStyle(el).fontSize) })),
      );
      expect(sizes.length).toBeGreaterThan(0);
      expect(sizes.filter((s) => s.px < 10.99)).toEqual([]);
    });
  }

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('shows the edit, still', async ({ page }) => {
      await page.goto('/');
      await editorDemo(page).scrollIntoViewIfNeeded();
      await finishTransitions(page);

      expect((await runningInDemo(page)).filter((a) => a.playState === 'running')).toEqual([]);
      await expect(page.getByText('(a) and (b) merged')).toHaveCSS('opacity', '1');
    });
  });
});

test.describe('the FAQ', () => {
  const item = (page: Page) => page.locator('#faq details').filter({ hasText: 'Is it free?' });
  const answer = (page: Page) => page.getByText('Yes. Margin is free and open source');

  test('an item opens and closes with Enter and Space', async ({ page }) => {
    await page.goto('/');
    const summary = item(page).locator('summary');

    for (const key of ['Enter', ' ']) {
      await summary.press(key);
      await finishTransitions(page);
      await expect(item(page)).toHaveAttribute('open');
      await expect(answer(page)).toBeVisible();

      await summary.press(key);
      await finishTransitions(page);
      await expect(item(page)).not.toHaveAttribute('open');
      await expect(answer(page)).toBeHidden();
    }
  });

  test('an item grows through the heights between closed and open', async ({ page }) => {
    await page.goto('/');
    const details = item(page);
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

    test('an item opens at once', async ({ page }) => {
      await page.goto('/');

      const opened = await item(page).evaluate((el) => {
        el.querySelector('summary')!.click();
        const animations = el.getAnimations().length + el.querySelector('p')!.getAnimations().length;
        return { open: (el as HTMLDetailsElement).open, animations };
      });

      expect(opened).toEqual({ open: true, animations: 0 });
      await expect(answer(page)).toBeVisible();
    });
  });
});

test('How it works puts its heading beside the steps on a desktop and above them on a phone', async ({ page }) => {
  const how = page.locator('#how');
  const heading = how.getByRole('heading', { name: 'How it works' });
  const steps = how.getByRole('listitem');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await settleLanding(page);
  await expect(steps).toHaveCount(3);
  const [h, first, last] = [await heading.boundingBox(), await steps.first().boundingBox(), await steps.last().boundingBox()];
  expect(h!.x + h!.width).toBeLessThan(first!.x);
  expect(last!.y).toBeGreaterThan(first!.y + first!.height - 1);

  await page.setViewportSize({ width: 375, height: 740 });
  await settleLanding(page);
  const [hp, firstP] = [await heading.boundingBox(), await steps.first().boundingBox()];
  expect(hp!.y + hp!.height).toBeLessThanOrEqual(firstP!.y);
  expect(firstP!.x + firstP!.width).toBeLessThanOrEqual(375);
});
