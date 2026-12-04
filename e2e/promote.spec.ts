import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { dropFiles, expectNoAxeViolations } from './support';

// "Question 7" comes out of sequence, so Margin skips it and Question 1 runs on to Question 2.
const misnumbered = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative.', x: 72, y: 130 },
          { text: 'Question 7', x: 72, y: 320 },
          { text: 'Sketch the graph.', x: 72, y: 350 },
          { text: 'Question 2', x: 72, y: 520 },
          { text: 'Prove the rule.', x: 72, y: 550 },
        ],
      },
    ],
  });

// Downloads the one worksheet and returns its lines in reading order.
async function worksheetLines(page: Page): Promise<{ text: string; page: number; y: number }[]> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download worksheet', exact: true }).click()]);
  const pages = await readVisibleText(new Uint8Array(readFileSync(await download.path())));
  return pages.flatMap((p) => p.items.map((i) => ({ text: i.text, page: p.pageNumber, y: i.y })));
}

test('makes a skipped label match a question from the keyboard, and the worksheet gives it working space of its own', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'tutorial.pdf', bytes: await misnumbered() }]);
  await page.getByRole('button', { name: 'Source PDF' }).click();

  const status = page.getByRole('region', { name: 'Editor' }).getByRole('status').locator('span').first();
  await expect(status).toHaveText('Page 1 of 1 · 2 questions · 100%');
  const markers = page.getByRole('button', { name: /^Make this a question/ });
  await expect(markers).toHaveCount(1);
  const marker = page.getByRole('button', { name: 'Make this a question: Question 7', exact: true });
  await expect(marker).toHaveText('+ Make this a question');
  await expectNoAxeViolations(page);

  await marker.focus();
  await page.keyboard.press('Enter');

  await expect(status).toHaveText('Question 7 · page 1 · 3 questions · 100%');
  await expect(page.getByRole('button', { name: 'Question 7', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(markers).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download worksheet', exact: true })).toBeEnabled();

  const lines = await worksheetLines(page);
  const at = (text: string) => lines.find((l) => l.text === text)!;
  // Working space now comes between Question 1 and Question 7.
  const before = at('Find the derivative.');
  const after = at('Question 7');
  expect(after.page > before.page || after.y - before.y > 250).toBe(true);
});
