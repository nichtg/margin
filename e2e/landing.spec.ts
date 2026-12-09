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
  await expect(desk.locator('svg.stack-scene')).toBeHidden();
  const paperNote = (await desk.getByText('Printed on A4', { exact: true }).boundingBox())!;
  const tabletNote = (await desk.getByText('On a tablet', { exact: true }).boundingBox())!;

  expect(paperNote.x + paperNote.width).toBeLessThanOrEqual(scene.x);
  expect(tabletNote.x).toBeGreaterThanOrEqual(scene.x + scene.width);
  for (const note of [paperNote, tabletNote]) {
    expect(note.y).toBeGreaterThan(scene.y);
    expect(note.y).toBeLessThan(scene.y + scene.height / 2);
  }
});

for (const width of [320, 360, 390, 414, 600, 768]) {
  test(`at ${width} the desk is stacked down the page, its tablet note inside the section`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const desk = page.locator('#ready');
    await desk.scrollIntoViewIfNeeded();
    await finishTransitions(page);

    await expect(desk.locator('svg.stack-scene')).toBeVisible();
    await expect(desk.locator('svg.scene')).toBeHidden();
    const tabletNote = (await desk.getByText('Grid, half a page each.').boundingBox())!;
    const section = (await desk.boundingBox())!;
    expect(tabletNote.y + tabletNote.height).toBeLessThanOrEqual(section.y + section.height);
    const title = desk.getByText('On a tablet', { exact: true });
    const titleBox = (await title.boundingBox())!;
    const titleLine = await title.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    expect(titleBox.height).toBeLessThan(titleLine * 1.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('on a phone the stacked sheet reads at phone scale and the section stays about a screen tall', async ({ page }) => {
  const heights: number[] = [];
  for (const width of [390, 414]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    heights.push((await page.locator('#ready').boundingBox())!.height);
  }
  expect(heights[0]).toBeGreaterThan(950);
  expect(heights[0]).toBeLessThan(1060);
  expect(heights[1]).toBeLessThan(1060);

  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  const pxPerMm = await page.locator('#ready svg.stack-scene').evaluate((svg) => svg.getBoundingClientRect().width / 162);
  expect(pxPerMm).toBeGreaterThan(2.2);
  expect(pxPerMm).toBeLessThan(2.6);
});

for (const width of [1024, 1312, 1440]) {
  test(`at ${width} the headline sits on two lines and nothing scrolls sideways`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const lines = await page
      .getByRole('heading', { level: 1 })
      .evaluate((h1) => Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)));
    expect(lines).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('at 1440 the hero page is about 600px wide and reads at 11px or more', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  const sheet = await page.locator('.hero .page').boundingBox();
  expect(sheet!.width).toBeGreaterThanOrEqual(560);
  expect(sheet!.width).toBeLessThanOrEqual(620);
  const smallest = await page
    .locator('.hero .page .line')
    .evaluateAll((lines) => Math.min(...lines.map((line) => parseFloat(getComputedStyle(line).fontSize))));
  expect(smallest).toBeGreaterThanOrEqual(11);
  expect((await page.getByRole('group', { name: 'Show the paper as' }).boundingBox())!.height).toBeGreaterThanOrEqual(36);
});

test('at 1440 the margin notes sit beside the page, numbered top to bottom', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const sheet = (await page.locator('.hero .page').boundingBox())!;
  const notes = page.getByRole('list', { name: 'Features' }).getByRole('listitem');
  await expect(notes).toHaveCount(4);
  let above = 0;
  for (const note of await notes.all()) {
    const box = (await note.boundingBox())!;
    expect(box.x).toBeGreaterThan(sheet.x + sheet.width);
    expect(box.y).toBeGreaterThan(above);
    above = box.y;
  }
  expect(above + 40).toBeLessThan(sheet.y + sheet.height + 80);
});

test('on a phone the notes follow the toggle as a list, the whole-worksheet ones grouped', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const toggle = (await page.getByRole('group', { name: 'Show the paper as' }).boundingBox())!;
  expect(toggle.y + toggle.height).toBeLessThan(844 * 1.25);
  const notes = page.getByRole('list', { name: 'Features' }).getByRole('listitem');
  expect((await notes.first().boundingBox())!.y).toBeGreaterThan(toggle.y + toggle.height);
  await expect(page.getByText('About the whole worksheet')).toBeVisible();
  const about = (await page.getByText('About the whole worksheet').boundingBox())!;
  expect(about.y).toBeLessThan((await page.getByText('A whole batch, one ZIP.').boundingBox())!.y);
  expect(about.y).toBeGreaterThan((await page.getByText('Space under every sub-part.').boundingBox())!.y);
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
