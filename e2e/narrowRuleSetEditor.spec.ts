import { expect, test, type Locator, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

const paper = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: '(a) Find x.', x: 90, y: 130 },
          { text: '(b) Find y.', x: 90, y: 220 },
          { text: 'Question 2', x: 72, y: 400 },
          { text: 'Integrate sin x.', x: 72, y: 430 },
        ],
      },
    ],
  });

async function choosePaper(page: Page) {
  await page.goto('/app');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose PDFs' }).click()]);
  await chooser.setFiles([{ name: 'Midterm.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await paper()) }]);
  await expect(page.getByRole('heading', { name: '1 paper 1 ready' })).toBeVisible();
}

async function fromTheMenu(page: Page, item: 'New' | 'Edit') {
  await page.getByRole('button', { name: /^Rule set: / }).click();
  const menu = page.getByRole('menu', { name: 'Rule sets' });
  await expect(menu.getByRole('menuitem', { name: item, exact: true })).not.toHaveAttribute('aria-disabled', 'true');
  await expect(menu).not.toContainText('larger screen');
  await menu.getByRole('menuitem', { name: item, exact: true }).click();
}

async function expectTouchTargets(page: Page) {
  const small = await page.locator('button:visible, a:visible, select:visible, [role="radio"]:visible, [role="switch"]:visible, input[type="checkbox"]:visible').evaluateAll((els) =>
    els
      .filter((el) => !el.closest('.page') && !el.closest('.f-help'))
      .map((el) => ({ el, box: (el.closest('label') ?? el).getBoundingClientRect() }))
      .filter(({ box }) => box.height < 44 || box.width < 44)
      .map(({ el, box }) => `${el.textContent?.trim() || el.getAttribute('aria-label')} ${Math.round(box.width)}x${Math.round(box.height)}`),
  );
  expect(small).toEqual([]);
}

const settingsOf = (mode: Locator) => mode.getByRole('complementary', { name: 'Rule set settings' });
const previewOf = (mode: Locator) => mode.getByRole('region', { name: 'Preview' });
const back = (mode: Locator) => mode.getByRole('button', { name: 'Settings', exact: true });
const counts = (mode: Locator) => mode.locator('.nbar').getByRole('status');

async function expectStacked(page: Page, mode: Locator, width: number) {
  await expect(settingsOf(mode)).toBeVisible();
  await expect(previewOf(mode)).toBeHidden();
  await expect(mode.getByRole('button', { name: 'Preview', exact: true })).toBeVisible();
  expect((await settingsOf(mode).boundingBox())!.width).toBe(width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

async function expectSideBySide(mode: Locator) {
  await expect(settingsOf(mode)).toBeVisible();
  await expect(previewOf(mode)).toBeVisible();
  await expect(mode.getByRole('button', { name: 'Preview', exact: true })).toBeHidden();
  await expect(back(mode)).toBeHidden();
}

test.describe('the Rule Set Editor on a 390 × 844 phone with touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('Edit opens the settings full width over a bar of live counts, and Preview opens on the view the last change affected', async ({ page }) => {
    await choosePaper(page);
    await fromTheMenu(page, 'Edit');
    const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
    await expectStacked(page, mode, 390);

    await expect(counts(mode)).toContainText('Finds 2 questions · 2 sub-parts');
    await expect(counts(mode)).toContainText('Worksheet: 1 page · 3 working spaces');
    const bar = (await mode.locator('.nbar').boundingBox())!;
    expect(bar.y + bar.height).toBeCloseTo(844, 0);
    await expectTouchTargets(page);
    await expectNoAxeViolations(page);
    await expectButtonLabelsInOneRun(page);

    await mode.getByRole('button', { name: /^Worksheet defaults/ }).click();
    await page.getByRole('radiogroup', { name: 'Space under each question or sub-part' }).getByRole('radio', { name: '2 pages' }).click();
    await expect(counts(mode)).toContainText('Worksheet: 6 pages · 3 working spaces');

    await mode.getByRole('button', { name: 'Preview', exact: true }).click();
    await expect(previewOf(mode)).toBeVisible();
    await expect(settingsOf(mode)).toBeHidden();
    await expect(back(mode)).toBeFocused();
    await expect(mode.getByRole('group', { name: 'Preview shows' }).getByRole('button', { name: 'Worksheet' })).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expectTouchTargets(page);
    await expectNoAxeViolations(page);
    await expectButtonLabelsInOneRun(page);

    await back(mode).click();
    await expect(settingsOf(mode)).toBeVisible();
    await expect(mode.getByRole('button', { name: 'Preview', exact: true })).toBeFocused();

    await mode.getByRole('button', { name: /^Sub-parts/ }).click();
    await mode.getByRole('checkbox', { name: 'Structured questions' }).uncheck();
    await expect(counts(mode)).toContainText('Worksheet: 4 pages · 2 working spaces');
    await mode.getByRole('button', { name: 'Preview', exact: true }).click();
    await expect(mode.getByRole('group', { name: 'Preview shows' }).getByRole('button', { name: 'Questions found' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('New opens a blank rule set, with the settings full width', async ({ page }) => {
    await choosePaper(page);
    await fromTheMenu(page, 'New');
    const mode = page.getByRole('main', { name: 'New rule set' });
    await expectStacked(page, mode, 390);
    await expect(counts(mode)).toContainText('Fix the rule set to update the preview');
    await expectTouchTargets(page);
    await expectNoAxeViolations(page);
  });
});

test('on a portrait tablet, the layout is stacked and “Skip to preview” opens the preview; from 900px it is side by side', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await choosePaper(page);
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expectStacked(page, mode, 820);

  await mode.getByRole('button', { name: 'Done' }).focus();
  await page.keyboard.press('Tab');
  await expect(mode.getByRole('link', { name: 'Skip to preview' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(previewOf(mode)).toBeVisible();
  await expect(back(mode)).toBeFocused();
  await back(mode).click();

  await page.setViewportSize({ width: 834, height: 1194 });
  await expectStacked(page, mode, 834);

  for (const [width, height] of [
    [900, 1000],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expectSideBySide(mode);
  }
});
