import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { dropFiles, expectNoAxeViolations } from './support';

// "Question 2" at line start is really a cross-reference inside Question 1.
const crossReference = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Prove the result below, then use it as in', x: 72, y: 130 },
          { text: 'Question 2 of the previous tutorial.', x: 72, y: 160 },
          { text: 'Question 3', x: 72, y: 400 },
          { text: 'Simplify the expression.', x: 72, y: 430 },
        ],
      },
    ],
  });

// Downloads the one worksheet and returns its text in reading order.
async function worksheetText(page: Page): Promise<string[]> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download worksheet', exact: true }).click()]);
  return (await readVisibleText(new Uint8Array(readFileSync(await download.path())))).flatMap((p) => p.items.map((i) => i.text));
}

test('the editor selects a question, says where it is, and “Not a question” rebuilds the worksheet', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'tutorial.pdf', bytes: await crossReference() }]);
  await page.getByRole('button', { name: 'Source PDF' }).click();

  const editor = page.getByRole('region', { name: 'Editor' });
  // The first line; the second is for phones only.
  const status = editor.getByRole('status').locator('span').first();
  await expect(status).toHaveText('Page 1 of 1 · 3 questions · 100%');

  const tools = page.getByRole('toolbar', { name: 'Editor tools' });
  await expect(tools.getByRole('button', { name: 'Move where a question starts or ends' })).toHaveAttribute('aria-keyshortcuts', 'M');
  await expect(tools.getByRole('button', { name: 'Split here' })).toHaveAttribute('aria-keyshortcuts', 'S');
  await tools.getByRole('button', { name: 'Split here' }).hover();
  await expect(page.locator('[data-tooltip-content]')).toHaveText('Split here S');

  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  const panel = page.getByRole('complementary', { name: 'Selected question' });
  await expect(panel.getByRole('heading', { name: 'Question 2' })).toBeVisible();
  await expect(panel).toContainText('Page 1');
  await expect(panel).toContainText('Move M changes where it starts or ends. Split S cuts it in two.');
  await expect(status).toHaveText('Question 2 · page 1 · 3 questions · 100%');
  await expectNoAxeViolations(page);

  await page.keyboard.press('m');
  await expect(tools.getByRole('button', { name: 'Move where a question starts or ends' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('+');
  await expect(status).toContainText('110%');

  await panel.getByRole('button', { name: 'Not a question' }).click();
  await expect(panel).toContainText('Not a question: its content joins the question before it.');
  await expect(status).toHaveText('Question 2 · page 1 · 2 questions · 110%');
  await expect(page.getByRole('button', { name: 'Download worksheet', exact: true })).toBeEnabled();
  expect(await worksheetText(page)).toEqual([
    'Question 1',
    'Prove the result below, then use it as in',
    'Question 2 of the previous tutorial.',
    'Question 3',
    'Simplify the expression.',
  ]);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('complementary', { name: 'Paper' })).toBeVisible();
});

test('leaving the page with edits asks first; without edits it does not', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'tutorial.pdf', bytes: await crossReference() }]);
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await page.getByRole('button', { name: 'Question 2', exact: true }).click();

  const asked: string[] = [];
  page.on('dialog', (dialog) => {
    asked.push(dialog.type());
    void dialog.dismiss();
  });
  await page.reload();
  expect(asked).toEqual([]);

  await dropFiles(page, [{ name: 'tutorial.pdf', bytes: await crossReference() }]);
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  await page.getByRole('button', { name: 'Not a question' }).click();
  await expect(page.getByRole('button', { name: 'Download worksheet', exact: true })).toBeEnabled();
  await page.close({ runBeforeUnload: true });
  await expect.poll(() => asked).toEqual(['beforeunload']);
});
