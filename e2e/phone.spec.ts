import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { passwordProtect, truncate } from '../tests/fixtures/fileIssues';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { expectNoAxeViolations } from './support';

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

// Every visible button, link and select on the page is a 44px touch target at least.
async function expectTouchTargets(page: Page) {
  const small = await page.locator('button:visible, a:visible, select:visible, [role="radio"]:visible, [role="switch"]:visible').evaluateAll((els) =>
    els
      .map((el) => ({ el, box: (el.closest('label') ?? el).getBoundingClientRect() }))
      .filter(({ box }) => box.height < 44 || box.width < 44)
      .map(({ el, box }) => `${el.textContent?.trim() || el.getAttribute('aria-label')} ${Math.round(box.width)}x${Math.round(box.height)}`),
  );
  expect(small).toEqual([]);
}

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

test('journey 6: at a phone viewport: open the settings sheet, change a setting, download, then manage the batch', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Add PDFs' })).toBeVisible();
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);

  await choosePdfs(page, [{ name: 'calculus.pdf', bytes: await twoQuestions() }]);
  const download = page.getByRole('button', { name: 'Download worksheet', exact: true });
  await expect(download).toBeVisible();

  // Two rows: the rule set chip, whole, on the first; Settings beside Download on the second.
  const chip = page.getByRole('button', { name: 'Rule set Question N' });
  const settings = page.getByRole('button', { name: 'Settings' });
  expect((await boxOf(settings)).y).toBeGreaterThan((await boxOf(chip)).y + 20);
  expect(Math.abs((await boxOf(settings)).y - (await boxOf(download)).y)).toBeLessThan(2);
  expect(await chip.locator('.chip-name').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

  // The preview flows at full height, and says where the editor is.
  await expect(page.getByText('Open Margin on a tablet or computer to use the editor.')).toBeVisible();
  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  expect(await page.getByRole('region', { name: 'Pages' }).evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  await expect(page.getByText('Working space: ½ page, blank · cover page kept')).toBeVisible();
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);

  // Escape closes the sheet and gives focus back to Settings.
  await settings.click();
  const sheet = page.getByRole('dialog', { name: 'Batch settings' });
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(settings).toBeFocused();

  await settings.click();
  await expect(sheet.getByRole('status')).toHaveText('Applies to this worksheet. Changing a setting rebuilds it.');
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);
  await sheet.getByRole('radio', { name: 'Own page' }).click();
  await expect(sheet.getByRole('radio', { name: 'Own page' })).toHaveAttribute('aria-checked', 'true');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText('Working space: Own page, blank · cover page kept')).toBeVisible();

  await expect(download).not.toHaveAttribute('aria-disabled', 'true');
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  expect(await readVisibleText(new Uint8Array(readFileSync(await file.path())))).toHaveLength(2);

  // The chip menu picks rule sets but leaves New and Edit to a larger screen.
  await chip.click();
  const menu = page.getByRole('menu', { name: 'Rule sets' });
  await expect(menu).toBeVisible();
  for (const item of [menu.getByRole('menuitem', { name: /^New/ }), menu.getByRole('menuitem', { name: /^Edit/ })]) {
    await expect(item).toHaveAttribute('aria-disabled', 'true');
    await expect(item).toContainText('Needs a larger screen');
  }
  await expect(menu.getByRole('menuitem', { name: 'Import', exact: true })).not.toHaveAttribute('aria-disabled', 'true');
  await expect(menu.getByRole('menuitem', { name: 'Copy share link', exact: true })).not.toHaveAttribute('aria-disabled', 'true');
  await expectNoAxeViolations(page);

  // Duplicate says editing needs a larger screen, and Back keeps no copy.
  await menu.getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode.getByRole('heading', { name: 'Editing rule sets needs a larger screen' })).toBeVisible();
  const back = mode.getByRole('button', { name: 'Back' });
  expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expectNoAxeViolations(page);
  await back.click();
  await expect(mode).toHaveCount(0);
  await expect(chip).toBeVisible();
  await chip.click();
  await expect(menu.getByRole('menuitemradio', { name: /copy/ })).toHaveCount(0);
  await page.keyboard.press('Escape');

  // With more papers the batch folds into a select, and the Undo toast covers no action.
  const [more] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Add PDFs' }).click()]);
  await more.setFiles([
    { name: 'Locked final.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await passwordProtect(await twoQuestions())) },
    { name: 'Torn tutorial.pdf', mimeType: 'application/pdf', buffer: Buffer.from(truncate(await twoQuestions())) },
  ]);
  const picker = page.getByRole('combobox', { name: 'Paper' });
  await expect(page.getByText('Batch · 3 PDFs')).toBeVisible();
  await picker.selectOption({ label: 'Locked final.pdf · Can’t open' });
  await expect(page.getByRole('heading', { name: 'This PDF has a password' })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole('button', { name: 'Remove from batch' }).click();
  const toast = page.getByRole('status').filter({ hasText: 'Removed' });
  await expect(toast).toContainText('Removed Locked final.pdf.');
  await expect(page.getByRole('heading', { name: 'This PDF is damaged' })).toBeVisible();

  // The next card's actions stay clear of the toast.
  const t = await boxOf(toast);
  for (const action of await page.getByRole('region', { name: 'Pages' }).getByRole('button').all()) {
    const a = await boxOf(action);
    const overlaps = a.x < t.x + t.width && t.x < a.x + a.width && a.y < t.y + t.height && t.y < a.y + a.height;
    expect(overlaps).toBe(false);
  }
  await expectTouchTargets(page);
  await expectNoAxeViolations(page);
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('heading', { name: 'This PDF has a password' })).toBeVisible();
});
