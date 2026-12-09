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
