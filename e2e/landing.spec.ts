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
