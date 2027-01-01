import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { SAMPLE_PAPER } from '../src/ui/landing/links';
import { dropFiles } from './support';

const ruleSetEditor = (page: Page) => page.getByRole('main', { name: 'Edit “Question N (copy)”' });
const tool = (page: Page, name: 'Move' | 'Split' | 'Merge') => page.getByRole('button', { name, exact: true });

async function editRuleSetFromPanel(page: Page) {
  await page.getByRole('button', { name: /^Rule set/ }).click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  await expect(ruleSetEditor(page)).toBeVisible();
}

async function editRuleSetFromSheet(page: Page) {
  await page.getByRole('button', { name: 'Settings' }).click();
  await editRuleSetFromPanel(page);
  await expect(page.getByRole('dialog', { name: 'Batch settings', includeHidden: true })).toHaveCount(0);
}

async function closeRuleSetEditor(page: Page, button: 'Cancel' | 'Done') {
  await ruleSetEditor(page).getByRole('button', { name: button, exact: true }).click();
  await expect(ruleSetEditor(page)).toHaveCount(0);
}

async function expectMergedAndNotMoving(page: Page) {
  await expect(tool(page, 'Split')).toBeEnabled();
  await expect(tool(page, 'Merge')).toBeDisabled();
  await expect(tool(page, 'Move')).toHaveAttribute('aria-pressed', 'false');
}

async function expectShortcutsWork(page: Page) {
  await page.keyboard.press('m');
  await expect(tool(page, 'Move')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('m');
  await expect(tool(page, 'Move')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('s');
  await expect(tool(page, 'Merge')).toBeEnabled();
  await expect(tool(page, 'Split')).toBeDisabled();
  await page.keyboard.press('ControlOrMeta+z');
  await expectMergedAndNotMoving(page);
}

const LAYOUTS = [
  { name: 'side panel', viewport: { width: 1440, height: 900 }, editRuleSet: editRuleSetFromPanel },
  { name: 'docked Question toolbar', viewport: { width: 820, height: 1180 }, editRuleSet: editRuleSetFromSheet },
];

for (const { name, viewport, editRuleSet } of LAYOUTS) {
  test.describe(`with the ${name}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await page.goto(SAMPLE_PAPER);
      await page.getByRole('button', { name: 'Open sample-paper.pdf' }).click();
      await page.getByRole('button', { name: 'Source PDF', exact: true }).click();
      await page.getByRole('button', { name: 'Question 1', exact: true }).click();
      await tool(page, 'Merge').click();
      await expectMergedAndNotMoving(page);
    });

    for (const key of ['s', 'm', 'ControlOrMeta+z']) {
      test(`${key} in the Rule Set Editor leaves the selected Question alone, and works again after Cancel`, async ({ page }) => {
        await editRuleSet(page);
        await page.keyboard.press(key);
        await closeRuleSetEditor(page, 'Cancel');
        await expectMergedAndNotMoving(page);
        await expectShortcutsWork(page);
      });
    }

    test('the shortcuts work again after Done', async ({ page }) => {
      await editRuleSet(page);
      await closeRuleSetEditor(page, 'Done');
      const rerun = page.getByRole('alertdialog', { name: /^Re-run the batch/ });
      await rerun.getByRole('button', { name: 'Cancel' }).click();
      await expect(rerun).toHaveCount(0);
      await expectMergedAndNotMoving(page);
      await expectShortcutsWork(page);
    });
  });
}

test('Ctrl/⌘+Z in the Rule Set Editor doesn’t bring back a removed paper, and does after Cancel', async ({ page }) => {
  const bytes = await makeSourcePdf({ pages: [{ lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'Find x.', x: 72, y: 130 }] }] });
  await page.goto('/app');
  await dropFiles(page, ['a.pdf', 'b.pdf'].map((name) => ({ name, bytes })));
  const removeFirst = page.getByRole('button', { name: 'Remove a.pdf' });
  await expect(page.getByRole('heading', { name: '2 papers 2 ready' })).toBeVisible();
  await removeFirst.click();
  const undoMessage = page.locator('[role="status"]').filter({ hasText: 'Removed a.pdf.' });
  await undoMessage.hover();

  await page.getByRole('button', { name: 'Edit rule set' }).press('Enter');
  await expect(ruleSetEditor(page)).toBeVisible();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(undoMessage).toBeAttached();
  await closeRuleSetEditor(page, 'Cancel');
  await expect(removeFirst).toHaveCount(0);

  await page.keyboard.press('ControlOrMeta+z');
  await expect(removeFirst).toBeVisible();
});

test('Ctrl/⌘+U in the Rule Set Editor doesn’t open the file picker, and does after Cancel', async ({ page }) => {
  let pickersOpened = 0;
  page.on('filechooser', () => pickersOpened++);
  await page.goto('/app');
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  await expect(ruleSetEditor(page)).toBeVisible();
  await page.keyboard.press('ControlOrMeta+u');
  await closeRuleSetEditor(page, 'Cancel');
  const picker = page.waitForEvent('filechooser');
  await page.keyboard.press('ControlOrMeta+u');
  await picker;
  expect(pickersOpened).toBe(1);
});
