import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { passwordProtect, truncate } from '../tests/fixtures/fileIssues';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { expectButtonLabelsInOneRun, expectNoAxeViolations, finishTransitions } from './support';

test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

const twoQuestions = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative of x squared.', x: 72, y: 130 },
          { text: 'Question 2', x: 72, y: 400 },
          { text: 'Integrate sin x.', x: 72, y: 430 },
        ],
      },
    ],
  });

async function choosePdfs(page: Page, files: { name: string; bytes: Uint8Array }[]) {
  const choose = page.getByRole('button', { name: 'Choose PDFs' });
  expect((await choose.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), choose.click()]);
  await chooser.setFiles(files.map((f) => ({ name: f.name, mimeType: 'application/pdf', buffer: Buffer.from(f.bytes) })));
}

async function expectTouchTargets(page: Page) {
  const small = await page.locator('button:visible, a:visible, select:visible, [role="radio"]:visible, [role="switch"]:visible').evaluateAll((els) =>
    els
      .filter((el) => !el.closest('[data-page]'))
      .map((el) => ({ el, box: (el.closest('label') ?? el).getBoundingClientRect() }))
      .filter(({ box }) => box.height < 44 || box.width < 44)
      .map(({ el, box }) => `${el.textContent?.trim() || el.getAttribute('aria-label')} ${Math.round(box.width)}x${Math.round(box.height)}`),
  );
  expect(small).toEqual([]);
}

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

const PHONE_WIDTHS_PX = [375, 390, 440];

const spaceToRightEdgeInside = async (box: Locator, control: Locator) => {
  const innerRight = await box.evaluate((el) => el.getBoundingClientRect().left + el.clientLeft + el.clientWidth);
  const { x, width } = await boxOf(control);
  return innerRight - (x + width);
};

test('the set-up card’s Batch list at 390 × 844: rows on one line, Add PDFs 12px inside the box, no sideways scroll, a pinned download bar, 44px targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app');
  const bar = page.locator('#download-why');
  await expect(bar).toHaveCount(0);

  const longName = 'CS2040 Data Structures and Algorithms AY23-24 Semester 1 Final Examination.pdf';
  await choosePdfs(page, [
    { name: longName, bytes: await twoQuestions() },
    { name: 'Locked final.pdf', bytes: await passwordProtect(await twoQuestions()) },
    { name: 'calculus.pdf', bytes: await twoQuestions() },
    { name: 'algebra.pdf', bytes: await twoQuestions() },
    { name: 'geometry.pdf', bytes: await twoQuestions() },
    { name: 'statistics.pdf', bytes: await twoQuestions() },
  ]);
  await expect(page.getByRole('heading', { name: '6 papers 5 ready 1 can’t open' })).toBeVisible();
  await expect(bar).toHaveText('5 worksheets as a ZIP.');

  const name = page.getByTitle(longName);
  expect(await name.evaluate((el) => el.scrollWidth > el.clientWidth && el.getBoundingClientRect().height <= 24)).toBe(true);
  const [open, check] = [await boxOf(page.getByRole('button', { name: 'Open calculus.pdf' })), await boxOf(page.getByRole('button', { name: `Open ${longName}` }))];
  expect([open.x, open.width]).toEqual([check.x, check.width]);
  expect(open.width).toBe(86);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  const batch = page.getByRole('region', { name: '6 papers' });
  for (const width of PHONE_WIDTHS_PX) {
    await page.setViewportSize({ width, height: 844 });
    expect(await spaceToRightEdgeInside(batch, page.getByRole('button', { name: 'Add PDFs' }))).toBeCloseTo(12, 0);
    expect(await spaceToRightEdgeInside(batch, page.getByRole('button', { name: 'Remove calculus.pdf' }))).toBeCloseTo(0, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });

  const pinned = await boxOf(page.locator('section.card .foot:has(#download-why)'));
  expect(pinned.y + pinned.height).toBeCloseTo(844, 0);
  expect([pinned.x, pinned.width]).toEqual([0, 390]);
  expect((await boxOf(page.getByRole('button', { name: /^Download worksheets/ }))).height).toBeGreaterThanOrEqual(48);
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);
});

test('journey 6: at a phone viewport: open the settings sheet, change a setting, download, then manage the batch', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await choosePdfs(page, [{ name: 'calculus.pdf', bytes: await twoQuestions() }]);
  const open = page.getByRole('button', { name: 'Open calculus.pdf' });
  await expect(open).toBeVisible();
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);
  await open.click();
  const download = page.getByRole('button', { name: 'Download worksheet', exact: true });
  await expect(download).toBeVisible();

  const settings = page.getByRole('button', { name: 'Settings' });
  expect(Math.abs((await boxOf(settings)).y - (await boxOf(page.getByRole('button', { name: 'Add PDFs' }))).y)).toBeLessThan(2);
  expect((await boxOf(download)).y).toBeGreaterThan((await boxOf(settings)).y + 20);
  await expect(page.getByRole('banner').getByRole('button', { name: /Rule set/ })).toHaveCount(0);

  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Question toolbar' })).toHaveCount(0);
  expect(await page.getByRole('region', { name: 'Pages' }).evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  await expect(page.getByText('Working space: ¼ page, blank · cover page kept')).toBeVisible();
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await settings.click();
  const sheet = page.getByRole('dialog', { name: 'Batch settings' });
  await expect(sheet).toBeVisible();
  const chip = sheet.getByRole('button', { name: 'Rule set Question N' });
  await expect(chip).toBeVisible();
  expect(await chip.locator('.chip-name').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(settings).toBeFocused();

  await settings.click();
  await expect(sheet.getByRole('status')).toHaveText('Applies to this worksheet. Changing a setting rebuilds it.');
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);
  await sheet.getByRole('radio', { name: '1 page' }).click();
  await expect(sheet.getByRole('radio', { name: '1 page' })).toHaveAttribute('aria-checked', 'true');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText('Working space: 1 page, blank · cover page kept')).toBeVisible();

  await expect(download).not.toHaveAttribute('aria-disabled', 'true');
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  expect(await readVisibleText(new Uint8Array(readFileSync(await file.path())))).toHaveLength(2);

  await settings.click();
  await chip.click();
  const menu = page.getByRole('menu', { name: 'Rule sets' });
  await expect(menu).toBeVisible();
  for (const item of [menu.getByRole('menuitem', { name: /^New/ }), menu.getByRole('menuitem', { name: /^Edit/ })]) {
    await expect(item).not.toHaveAttribute('aria-disabled', 'true');
    await expect(item).not.toContainText('larger screen');
  }
  await expect(menu.getByRole('menuitem', { name: 'Import', exact: true })).not.toHaveAttribute('aria-disabled', 'true');
  await expect(menu.getByRole('menuitem', { name: 'Copy share link', exact: true })).not.toHaveAttribute('aria-disabled', 'true');
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await menu.getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Rule set Question N (copy)' })).toBeVisible();
  await expect(page.getByRole('main', { name: /^Edit/ })).toHaveCount(0);
  await chip.click();
  await expect(menu.getByRole('menuitemradio', { name: 'Question N (copy)' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);

  const [more] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Add PDFs' }).click()]);
  await more.setFiles([
    { name: 'Locked final.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await passwordProtect(await twoQuestions())) },
    { name: 'Torn tutorial.pdf', mimeType: 'application/pdf', buffer: Buffer.from(truncate(await twoQuestions())) },
  ]);
  const batch = page.getByRole('region', { name: 'Batch' }).getByRole('button', { name: /^calculus\.pdf Batch · 3 PDFs/ });
  await batch.click();
  await page.getByRole('button', { name: /^Can’t open Locked final\.pdf/ }).click();
  await expect(batch).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'This PDF has a password' })).toBeVisible();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await page.getByRole('button', { name: 'Remove from batch' }).click();
  const toast = page.getByRole('status').filter({ hasText: 'Removed' });
  await expect(toast).toContainText('Removed Locked final.pdf.');
  await expect(page.getByRole('heading', { name: 'This PDF is damaged' })).toBeVisible();

  const t = await boxOf(toast);
  for (const action of await page.getByRole('region', { name: 'Pages' }).getByRole('button').all()) {
    const a = await boxOf(action);
    const overlaps = a.x < t.x + t.width && t.x < a.x + a.width && a.y < t.y + t.height && t.y < a.y + a.height;
    expect(overlaps).toBe(false);
  }
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('heading', { name: 'This PDF has a password' })).toBeVisible();
});

const acrossPages = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Line one.', x: 72, y: 130 },
          { text: 'Line two.', x: 72, y: 700 },
        ],
      },
      {
        lines: [
          { text: 'Line three.', x: 72, y: 100 },
          { text: 'Question 2', x: 72, y: 400 },
          { text: 'Answer both parts.', x: 72, y: 430 },
          { text: '(a) Define a stack.', x: 90, y: 460 },
          { text: '(b) Define a queue.', x: 90, y: 600 },
        ],
      },
    ],
  });

async function openInEditor(page: Page, name: string) {
  await choosePdfs(page, [
    { name, bytes: await acrossPages() },
    { name: 'calculus.pdf', bytes: await twoQuestions() },
  ]);
  await page.getByRole('button', { name: `Open ${name}`, exact: true }).click();
  await page.getByRole('button', { name: 'Source PDF' }).click();
}

async function expectInView(page: Page, edge: Locator) {
  const top = await boxOf(page.getByRole('banner'));
  const dock = await boxOf(page.getByRole('region', { name: 'Question toolbar' }));
  const at = await boxOf(edge);
  expect(at.y).toBeGreaterThanOrEqual(top.y + top.height);
  expect(at.y + at.height).toBeLessThanOrEqual(dock.y);
}

test.describe('the Question Editor at 390 × 844 with touch', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('one column with the Question toolbar docked at the bottom, Batch settings in a bottom sheet, and Earlier and Later moving an edge one block per tap', async ({ page }) => {
    await page.goto('/app');
    await openInEditor(page, 'across.pdf');

    const batch = page.getByRole('region', { name: 'Batch' }).getByRole('button', { name: /^across\.pdf/ });
    await expect(batch).toHaveAttribute('aria-expanded', 'false');
    await batch.click();
    await expect(page.getByRole('button', { name: /calculus\.pdf/ })).toBeVisible();
    await batch.click();
    await expect(page.getByRole('button', { name: /calculus\.pdf/ })).toHaveCount(0);

    const dock = page.getByRole('region', { name: 'Question toolbar' });
    await expect(dock).toHaveText('Tap a question on the source PDF to change it.');
    await page.getByRole('button', { name: 'Question 1', exact: true }).click();
    const pick = dock.getByRole('button', { name: /^Question 1/ });
    await expect(pick).toHaveAttribute('aria-expanded', 'false');
    const docked = await boxOf(dock);
    expect(docked.y + docked.height).toBeCloseTo(844, 0);
    const pages = await boxOf(page.getByRole('region', { name: 'Pages' }));
    expect(pages.x).toBeLessThanOrEqual(1);
    expect(pages.width).toBeGreaterThan(380);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    for (const label of await page.locator('kbd').all()) await expect(label).toBeHidden();
    await expectTouchTargets(page);
    await expectNoAxeViolations(page);
    await expectButtonLabelsInOneRun(page);
    await dock.getByRole('button', { name: 'More question actions' }).click();
    await expect(page.getByRole('menuitem', { name: /^Not a question/ })).toBeVisible();
    await expectTouchTargets(page);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);

    await pick.click();
    await expect(dock.getByRole('list', { name: 'Sub-parts' })).toHaveCount(0);
    await expect(dock).toContainText('This question has no sub-parts.');
    await dock.getByRole('button', { name: 'Next question' }).click();
    await expect(dock.getByRole('list', { name: 'Sub-parts' }).getByRole('listitem')).toHaveCount(2);
    await dock.getByRole('button', { name: 'Previous question' }).click();
    await pick.click();

    await page.getByRole('button', { name: 'Settings' }).click();
    const sheet = page.getByRole('dialog', { name: 'Batch settings' });
    await expect(sheet).toBeVisible();
    await finishTransitions(page);
    const settled = await boxOf(sheet);
    expect(settled.y + settled.height).toBeCloseTo(844, 0);
    expect(settled.width).toBeGreaterThan(380);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);

    await dock.getByRole('button', { name: 'Move', exact: true }).click();
    const ends = dock.getByRole('group', { name: 'Question 1 ends', exact: true });
    await expect(dock.getByRole('group', { name: 'Question 1 starts', exact: true }).getByRole('button', { name: 'Earlier' })).toBeDisabled();
    await expectTouchTargets(page);
    await expectNoAxeViolations(page);
    const edge = page.getByRole('slider', { name: 'End of Question 1' });
    await expect(edge).toHaveAttribute('aria-valuetext', /^Page 2, 1\d% down/);
    await expect(page.getByRole('region', { name: 'Question editor' }).getByRole('status').locator('span').first()).toHaveText(/^Question 1 · pages 1–2/);

    await ends.getByRole('button', { name: 'Earlier' }).click();
    await expect(edge).toHaveAttribute('aria-valuetext', /^Page 1, 8\d% down/);
    await expectInView(page, edge);
    await ends.getByRole('button', { name: 'Earlier' }).click();
    await expect(edge).toHaveAttribute('aria-valuetext', /^Page 1, 1\d% down/);
    await expectInView(page, edge);

    const status = page.getByRole('region', { name: 'Question editor' }).getByRole('status').locator('span').first();
    await expect(status).toHaveText(/^Question 1 · page 1 · 2 questions/);
    await dock.getByRole('button', { name: 'Done' }).click();
    await expect(dock.getByRole('group', { name: 'Question 1 ends', exact: true })).toHaveCount(0);
  });
});

test.describe('the Question Editor at 600 CSS px wide', () => {
  test.use({ viewport: { width: 600, height: 900 } });

  test('opens the Sub-part list from the start', async ({ page }) => {
    await page.goto('/app');
    await openInEditor(page, 'across.pdf');
    await page.getByRole('button', { name: 'Question 2', exact: true }).click();

    const dock = page.getByRole('region', { name: 'Question toolbar' });
    await expect(dock.getByRole('button', { name: /^Question 2/ })).toHaveAttribute('aria-expanded', 'true');
    await expect(dock.getByRole('list', { name: 'Sub-parts' }).getByRole('listitem')).toHaveCount(2);
  });
});

test.describe('the Question Editor on an 820 CSS px tablet with touch', () => {
  test.use({ viewport: { width: 820, height: 1180 } });

  test('keeps the narrow layout: one column, the Question toolbar docked, Batch settings in a bottom sheet, the Sub-part list open', async ({ page }) => {
    await page.goto('/app');
    await openInEditor(page, 'across.pdf');
    await page.getByRole('button', { name: 'Question 2', exact: true }).click();

    const dock = page.getByRole('region', { name: 'Question toolbar' });
    const docked = await boxOf(dock);
    expect(docked.y + docked.height).toBeCloseTo(1180, 0);
    await expect(dock.getByRole('list', { name: 'Sub-parts' }).getByRole('listitem')).toHaveCount(2);
    await expect(page.getByRole('complementary', { name: 'Selected question' })).toBeHidden();
    await expect(page.getByRole('region', { name: 'Batch' }).getByRole('button', { name: /^across\.pdf/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(820);

    await page.getByRole('button', { name: 'Settings' }).click();
    const sheet = page.getByRole('dialog', { name: 'Batch settings' });
    await expect(sheet).toBeVisible();
    await finishTransitions(page);
    const settled = await boxOf(sheet);
    expect(settled.y + settled.height).toBeCloseTo(1180, 0);
    await expectNoAxeViolations(page);
  });
});

const inTwoColumns = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 80 },
          ...Array.from({ length: 20 }, (_, i) => [
            { text: 'Left column of body text here', x: 72, y: 110 + 25 * i },
            { text: 'Right column of body text here', x: 320, y: 110 + 25 * i },
          ]).flat(),
        ],
      },
    ],
  });

const TAP_FROM_CORNER_PX = 20;

async function expectPagesEndAt(page: Page, bottom: number) {
  await expect
    .poll(async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const status = await boxOf(page.getByRole('region', { name: 'Question editor' }).getByRole('status'));
      return Math.round(status.y + status.height);
    })
    .toBe(bottom);
}

for (const [width, height] of [
  [390, 844],
  [820, 1180],
] as const) {
  test.describe(`the Question toolbar beside the Worksheet at ${width} × ${height} with touch`, () => {
    test.use({ viewport: { width, height } });

    const toolbar = (page: Page) => page.getByRole('region', { name: 'Question toolbar' });
    const show = (page: Page, view: 'Worksheet' | 'Source PDF') => page.getByRole('button', { name: view, exact: true }).click();
    const tapWorksheet = async (page: Page) => {
      const sheet = page.getByRole('img', { name: /^Page 1 of / });
      await expect(sheet).toBeVisible();
      await sheet.tap({ position: { x: TAP_FROM_CORNER_PX, y: TAP_FROM_CORNER_PX } });
    };

    test('goes away with its hint, leaving no blank strip, and comes back with the Source PDF', async ({ page }) => {
      await page.goto('/app');
      await openInEditor(page, 'across.pdf');
      await expect(toolbar(page)).toHaveText('Tap a question on the source PDF to change it.');

      await show(page, 'Worksheet');
      await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
      await expect(toolbar(page)).toHaveCount(0);
      await expect(page.getByText('Tap a question on the source PDF')).toHaveCount(0);
      await expectPagesEndAt(page, height);
      await expectNoAxeViolations(page);

      await show(page, 'Source PDF');
      await expect(toolbar(page)).toHaveText('Tap a question on the source PDF to change it.');
    });

    test('keeps the Question, its open Sub-part list and Move through a visit to the Worksheet, whatever is tapped or pressed there', async ({ page }) => {
      await page.goto('/app');
      await openInEditor(page, 'across.pdf');
      await page.getByRole('button', { name: 'Question 2', exact: true }).click();
      const dock = toolbar(page);
      const pick = dock.getByRole('button', { name: /^Question 2/ });
      if ((await pick.getAttribute('aria-expanded')) === 'false') await pick.click();
      await dock.getByRole('button', { name: 'Merge', exact: true }).click();
      await expect(dock).toContainText('Shares working space with the one before');
      await dock.getByRole('button', { name: 'Move', exact: true }).click();
      await expect(dock.getByRole('group', { name: 'Question 2 starts', exact: true })).toBeVisible();

      await show(page, 'Worksheet');
      await expect(dock).toHaveCount(0);
      await tapWorksheet(page);
      for (const key of ['m', 's', 'Escape']) await page.keyboard.press(key);
      await expect(page.getByRole('button', { name: 'Worksheet', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(dock).toHaveCount(0);
      await expectPagesEndAt(page, height);

      await show(page, 'Source PDF');
      await expect(pick).toHaveAttribute('aria-expanded', 'true');
      await expect(dock).toContainText('Shares working space with the one before');
      await expect(dock.getByRole('button', { name: 'Move', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(dock.getByRole('group', { name: 'Question 2 starts', exact: true })).toBeVisible();

      await page.keyboard.press('m');
      await expect(dock.getByRole('button', { name: 'Move', exact: true })).toHaveAttribute('aria-pressed', 'false');
      await page.keyboard.press('Escape');
      await expect(dock).toHaveText('Tap a question on the source PDF to change it.');
    });

    test('keeps only the check beside the Worksheet, and Looks right works there', async ({ page }) => {
      await page.goto('/app');
      await choosePdfs(page, [{ name: 'columns.pdf', bytes: await inTwoColumns() }]);
      await page.getByRole('button', { name: 'Check columns.pdf' }).click();
      await show(page, 'Source PDF');
      await page.getByRole('button', { name: 'Question 1', exact: true }).click();
      await expect(toolbar(page).getByRole('button', { name: 'Move', exact: true })).toBeVisible();

      await show(page, 'Worksheet');
      const dock = toolbar(page);
      await expect(dock).toHaveText('Needs a check Looks right');
      const strip = await boxOf(dock);
      expect(strip.y + strip.height).toBeCloseTo(height, 0);
      await expectPagesEndAt(page, Math.round(strip.y));
      expect((await boxOf(dock.getByRole('button', { name: 'Looks right' }))).height).toBeGreaterThanOrEqual(44);
      await expectNoAxeViolations(page);

      await dock.getByRole('button', { name: 'Looks right' }).click();
      await expect(dock).toHaveCount(0);
      await expectPagesEndAt(page, height);
      await show(page, 'Source PDF');
      await expect(dock.getByRole('button', { name: /^Question 1/ })).toBeVisible();
      await expect(dock.getByRole('button', { name: 'Looks right' })).toHaveCount(0);
    });
  });
}
