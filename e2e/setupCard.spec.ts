import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectButtonLabelsInOneRun, expectNoAxeViolations, finishTransitions } from './support';

const ruleSetPicker = (page: Page) => page.getByRole('button', { name: /^Rule set: / });

const paper = () => makeSourcePdf({ pages: [{ lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'Find x.', x: 72, y: 130 }] }] });

async function dropPapers(page: Page, names: string[]) {
  await page.goto('/app');
  await dropFiles(page, await Promise.all(names.map(async (name) => ({ name, bytes: await paper() }))));
  await expect(page.getByRole('heading', { name: `${names.length} papers ${names.length} ready` })).toBeVisible();
}

const undoMessage = (page: Page) => page.getByRole('status').filter({ hasText: 'Removed' });

async function undoMessageAndBar(page: Page) {
  await expect(undoMessage(page)).toBeVisible();
  await finishTransitions(page);
  return { message: (await undoMessage(page).boundingBox())!, bar: (await cardFoot(page).boundingBox())! };
}

const cardFoot = (page: Page) => page.locator('section.card .foot:has(#download-why)');
const cardBox = async (page: Page) => (await page.locator('section.card').boundingBox())!;
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('set-up card on a computer: the rule set menu, the settings tiles, the drop area’s paper and Ctrl+U', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByText('Labels like "Question 3", "Question 3:" or "Question 7A".')).toBeVisible();
  await expect(page.locator('kbd').filter({ hasText: 'Ctrl U' })).toBeVisible();

  await ruleSetPicker(page).click();
  const menu = page.getByRole('menu', { name: 'Rule sets' });
  await expect(menu.getByRole('menuitem', { name: 'Duplicate', exact: true })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  const tiles = page.getByRole('button', { name: /^Working space/ });
  await tiles.click();
  await page.getByRole('radio', { name: 'Lined' }).click();
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(tiles).toHaveAccessibleName(/Style Lined/);
  const drop = page.locator('.drop');
  await expect(drop).toHaveAttribute('data-style', 'lined');
  expect(await drop.evaluate((el) => getComputedStyle(el, '::before').backgroundImage)).toContain('linear-gradient');
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  const chooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Control+U');
  expect((await chooser).isMultiple()).toBe(true);

  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode).toBeVisible();
  await expect(mode.getByText('Editing a copy', { exact: true })).toBeVisible();
  await expect(mode.getByRole('heading', { level: 1 })).toHaveText('Question N (copy)');
  await mode.getByRole('button', { name: 'Cancel' }).click();
  await expect(mode).toHaveCount(0);
  await expect(ruleSetPicker(page)).toHaveAccessibleName('Rule set: Question N');
});

test('removing papers on a computer: focus moves to the next name, Ctrl+Z brings them back last first, and Undo sits bottom-left above the bar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await dropPapers(page, ['a.pdf', 'b.pdf', 'c.pdf']);

  await page.getByRole('button', { name: 'Remove b.pdf' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTitle('c.pdf')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: '2 papers 2 ready' })).toBeVisible();

  const { message, bar } = await undoMessageAndBar(page);
  expect(overlaps(message, bar)).toBe(false);
  expect(message.x).toBeLessThan(1440 / 4);
  expect(message.y + message.height).toBeCloseTo(900 - 24, 0);

  await page.getByRole('button', { name: 'Remove c.pdf' }).click();
  await expect(page.locator('#batch-heading')).toBeFocused();
  await expect(undoMessage(page)).toContainText('Removed c.pdf.');

  await page.keyboard.press('Control+Z');
  await expect(page.locator('#batch-heading')).toContainText('2 papers');
  await expect(undoMessage(page)).toContainText('Removed b.pdf.');
  await page.keyboard.press('Control+Z');
  await expect(page.locator('#batch-heading')).toContainText('3 papers');
  await expect(undoMessage(page)).toHaveCount(0);
  await expect(page.getByTitle(/\.pdf$/)).toHaveText(['a.pdf', 'b.pdf', 'c.pdf']);
});

test('the card’s foot: caption and Download sit inside the card under the Batch list, and stick to the screen’s bottom only while the card is taller', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await dropPapers(page, ['a.pdf', 'b.pdf']);
  const short = await cardBox(page);
  const foot = (await cardFoot(page).boundingBox())!;
  expect(Math.abs(foot.x - short.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(foot.x + foot.width - (short.x + short.width))).toBeLessThanOrEqual(1);
  expect(foot.y + foot.height).toBeCloseTo(short.y + short.height, -1);
  expect(foot.y + foot.height).toBeLessThan(900 - 40);
  expect(await cardFoot(page).evaluate((el) => getComputedStyle(el).boxShadow)).toBe('none');

  await dropFiles(page, await Promise.all(Array.from({ length: 10 }, async (_, i) => ({ name: `more ${i + 1}.pdf`, bytes: await paper() }))), 'main.setup');
  await expect(page.getByRole('heading', { name: '12 papers 12 ready' })).toBeVisible();
  const tall = await cardBox(page);
  expect(tall.y + tall.height).toBeGreaterThan(900);
  const stuck = (await cardFoot(page).boundingBox())!;
  expect(stuck.y + stuck.height).toBeCloseTo(900, 0);
  expect(Math.abs(stuck.x - tall.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(stuck.x + stuck.width - (tall.x + tall.width))).toBeLessThanOrEqual(1);

  await page.locator('main.setup').evaluate((el) => el.scrollTo(0, el.scrollHeight));
  const end = await cardBox(page);
  const rested = (await cardFoot(page).boundingBox())!;
  expect(rested.y + rested.height).toBeCloseTo(end.y + end.height, -1);
  expect(rested.y + rested.height).toBeLessThan(900 - 20);
});

test.describe('set-up card on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the Undo message sits just above the download bar, never over it', async ({ page }) => {
    await dropPapers(page, ['a.pdf', 'b.pdf']);
    await page.getByRole('button', { name: 'Remove a.pdf' }).click();

    const { message, bar } = await undoMessageAndBar(page);
    expect(message.y + message.height).toBeLessThanOrEqual(bar.y);
    expect(bar.y - (message.y + message.height)).toBeLessThan(24);
    expect(message.x).toBeGreaterThanOrEqual(0);
    expect(message.x + message.width).toBeLessThanOrEqual(390);
    expect(bar.x).toBe(0);
    expect(bar.width).toBe(390);
    await expectNoAxeViolations(page);
  });

  test('fits the screen, hides shortcut labels, and opens the rule set menu as a bottom sheet', async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await expect(page.locator('kbd')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Choose PDFs' })).toHaveAttribute('aria-keyshortcuts', 'Control+U Meta+U');
    await expect(page.getByText('Add your PDFs')).toBeVisible();

    const card = page.locator('.card');
    expect(await card.evaluate((el) => [getComputedStyle(el).borderTopStyle, getComputedStyle(el).paddingTop])).toEqual(['none', '0px']);

    const tileTops = await page.locator('.tile').evaluateAll((tiles) => tiles.map((t) => Math.round(t.getBoundingClientRect().top)));
    expect(tileTops).toHaveLength(3);
    expect(new Set(tileTops).size).toBe(1);

    const small = await page.locator('button:visible, [role="radio"]:visible, [role="switch"]:visible').evaluateAll((els) =>
      els
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.height < 44 || box.width < 44)
        .map(({ el, box }) => `${el.textContent?.trim()} ${Math.round(box.width)}x${Math.round(box.height)}`),
    );
    expect(small).toEqual([]);
    await expectNoAxeViolations(page);
    await expectButtonLabelsInOneRun(page);

    await ruleSetPicker(page).click();
    const menu = page.getByRole('menu', { name: 'Rule sets' });
    await expect(menu).toBeVisible();
    await finishTransitions(page);
    const sheet = (await menu.boundingBox())!;
    expect(sheet.x).toBe(0);
    expect(sheet.width).toBe(390);
    expect(Math.round(sheet.y + sheet.height)).toBe(844);
    await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);
    for (const item of await menu.locator('[role="menuitem"], [role="menuitemradio"]').all()) {
      await item.scrollIntoViewIfNeeded();
      const box = (await item.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(844);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoAxeViolations(page);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  });
});
