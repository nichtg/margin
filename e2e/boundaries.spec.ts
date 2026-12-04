import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { dropFiles, expectNoAxeViolations } from './support';

const A4_HEIGHT = 841.89;

// Question 2 runs on into a formula sheet, and Question 1 is really two questions.
const runOn = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative.', x: 72, y: 130 },
          { text: 'Then find its roots.', x: 72, y: 220 },
          { text: 'Question 2', x: 72, y: 320 },
          { text: 'Sketch the graph.', x: 72, y: 350 },
          { text: 'Formula sheet', x: 72, y: 700 },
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

test('journey 4: move where a question ends and split one in two, then check the rebuilt worksheet', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'tutorial.pdf', bytes: await runOn() }]);
  await page.getByRole('button', { name: 'Source PDF' }).click();
  expect((await worksheetLines(page)).map((l) => l.text)).toContain('Formula sheet');

  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  await page.keyboard.press('m');
  const end = page.getByRole('slider', { name: 'End of Question 2' });
  await expect(end).toBeVisible();
  await expectNoAxeViolations(page);

  // Drags the end up from below the formula sheet to above it; the rebuilt question ends at its last line.
  await end.scrollIntoViewIfNeeded();
  const sheet = await page.locator('[data-page="1"]').boundingBox();
  const handle = await end.boundingBox();
  await page.mouse.move(handle!.x + 40, handle!.y + handle!.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle!.x + 40, sheet!.y + sheet!.height * (500 / A4_HEIGHT), { steps: 8 });
  await page.mouse.up();
  await expect(end).toHaveAttribute('aria-valuetext', 'Page 1, 42% down');
  await expect(page.getByRole('button', { name: 'Download worksheet', exact: true })).toBeEnabled();
  expect((await worksheetLines(page)).map((l) => l.text)).toEqual([
    'Question 1',
    'Find the derivative.',
    'Then find its roots.',
    'Question 2',
    'Sketch the graph.',
  ]);

  // The keyboard moves a boundary too; Shift moves it a tenth of a page.
  const start = page.getByRole('slider', { name: 'Start of Question 2' });
  await start.focus();
  await page.keyboard.press('Shift+ArrowUp');
  await expect(start).toHaveAttribute('aria-valuetext', 'Page 1, 27% down');
  await expect(page.getByRole('button', { name: 'Download worksheet', exact: true })).toBeEnabled();

  await page.getByRole('button', { name: 'Question 1', exact: true }).click();
  await page.keyboard.press('s');
  const cut = page.getByRole('slider', { name: 'Where to split Question 1' });
  await cut.focus();
  await expectNoAxeViolations(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  const status = page.getByRole('region', { name: 'Editor' }).getByRole('status').locator('span').first();
  await expect(status).toHaveText('Question 1 · page 1 · 3 questions · 100%');
  await expect(page.getByRole('button', { name: 'Question 1 (split)', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download worksheet', exact: true })).toBeEnabled();
  const lines = await worksheetLines(page);
  const y = (text: string) => lines.find((l) => l.text === text)!;
  // Working space now comes between the two halves of Question 1.
  const first = y('Find the derivative.');
  const second = y('Then find its roots.');
  expect(second.page > first.page || second.y - first.y > 200).toBe(true);

  // With the Split tool, a click on the selected question cuts it there.
  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  await expect(page.getByRole('slider', { name: 'Where to split Question 2' })).toBeVisible();
  const pageBox = (await page.locator('[data-page="1"]').boundingBox())!;
  await page.mouse.click(pageBox.x + pageBox.width / 2, pageBox.y + pageBox.height * (335 / A4_HEIGHT));
  await expect(status).toHaveText('Question 2 · page 1 · 4 questions · 100%');
});
