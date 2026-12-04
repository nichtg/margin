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

// "Question 7" comes out of sequence, so Margin skips it and Question 1 runs on to Question 2, which has sub-parts.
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
          { text: 'Answer each part.', x: 72, y: 550 },
          { text: '(a)', x: 90, y: 580 },
          { text: 'Define a stack.', x: 120, y: 580 },
          { text: '(b)', x: 90, y: 610 },
          { text: 'Define a queue.', x: 120, y: 610 },
          { text: '(c)', x: 90, y: 640 },
          { text: 'Compare them.', x: 120, y: 640 },
        ],
      },
    ],
  });

const papers = async () => [
  { name: 'tutorial.pdf', bytes: await runOn() },
  { name: 'misnumbered.pdf', bytes: await misnumbered() },
];

// Downloads the open paper's worksheet and returns its lines in reading order, with their page and height on it.
async function worksheetLines(page: Page): Promise<{ text: string; page: number; y: number }[]> {
  const button = page.getByRole('button', { name: 'This worksheet', exact: true });
  await expect(button).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const pages = await readVisibleText(new Uint8Array(readFileSync(await download.path())));
  return pages.flatMap((p) => p.items.map((i) => ({ text: i.text, page: p.pageNumber, y: i.y })));
}

test('journey 4: move a boundary, split, promote, merge and leave out, then check the rebuilt worksheets', async ({ page }) => {
  const asked: string[] = [];
  page.on('dialog', (dialog) => {
    asked.push(dialog.type());
    void dialog.dismiss();
  });

  // Leaving without edits asks nothing.
  await page.goto('/app');
  await dropFiles(page, await papers());
  await expect(page.getByRole('complementary', { name: 'Batch' }).getByRole('status')).toHaveText(/2 ready/);
  await page.reload();
  expect(asked).toEqual([]);

  await dropFiles(page, await papers());
  const batch = page.getByRole('complementary', { name: 'Batch' });
  await batch.getByRole('button', { name: /tutorial\.pdf/ }).click();
  await page.getByRole('button', { name: 'Source PDF' }).click();
  expect((await worksheetLines(page)).map((l) => l.text)).toContain('Formula sheet');

  const editor = page.getByRole('region', { name: 'Editor' });
  // The first line; the second is for phones only.
  const status = editor.getByRole('status').locator('span').first();
  await expect(status).toHaveText('Page 1 of 1 · 2 questions · 100%');

  // The toolbar names each tool and its shortcut, is one tab stop, and arrow keys move between its buttons.
  const tools = page.getByRole('toolbar', { name: 'Editor tools' });
  await expect(tools.getByRole('button', { name: 'Move where a question starts or ends' })).toHaveAttribute('aria-keyshortcuts', 'M');
  await expect(tools.getByRole('button', { name: 'Split here' })).toHaveAttribute('aria-keyshortcuts', 'S');
  await tools.getByRole('button', { name: 'Split here' }).hover();
  await expect(page.locator('[data-tooltip-content]')).toHaveText('Split here S');
  await tools.getByRole('button', { name: 'Source PDF' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tools.getByRole('button', { name: 'Select a question' })).toBeFocused();
  await expect(tools.locator('button[tabindex="0"]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  const panel = page.getByRole('complementary', { name: 'Selected question' });
  await expect(panel.getByRole('heading', { name: 'Question 2' })).toBeVisible();
  await expect(panel).toContainText('Page 1');
  await expect(panel).toContainText('Move M changes where it starts or ends. Split S cuts it in two.');
  await expect(status).toHaveText('Question 2 · page 1 · 2 questions · 100%');

  await page.keyboard.press('m');
  await expect(tools.getByRole('button', { name: 'Move where a question starts or ends' })).toHaveAttribute('aria-pressed', 'true');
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
  // The formula sheet below the last question is shown as left out.
  await expect(editor.getByText('Left out of the worksheet')).toBeVisible();
  expect((await worksheetLines(page)).map((l) => l.text)).toEqual([
    'Question 1',
    'Find the derivative.',
    'Then find its roots.',
    'Question 2',
    'Sketch the graph.',
  ]);
  await expectNoAxeViolations(page);

  // The keyboard moves a boundary too; Shift moves it a tenth of a page.
  const start = page.getByRole('slider', { name: 'Start of Question 2' });
  await start.focus();
  await page.keyboard.press('Shift+ArrowUp');
  await expect(start).toHaveAttribute('aria-valuetext', 'Page 1, 27% down');
  await expect(page.getByRole('button', { name: 'This worksheet', exact: true })).toBeEnabled();

  await page.getByRole('button', { name: 'Question 1', exact: true }).click();
  await page.keyboard.press('s');
  const cut = page.getByRole('slider', { name: 'Where to split Question 1' });
  await cut.focus();
  await expectNoAxeViolations(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await expect(status).toHaveText('Question 1 · page 1 · 3 questions · 100%');
  await expect(page.getByRole('button', { name: 'Question 1 (split)', exact: true })).toBeVisible();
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

  // Zoom keys change the zoom; Escape clears the selection.
  await page.keyboard.press('+');
  await expect(status).toContainText('110%');
  await page.keyboard.press('-');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('complementary', { name: 'Paper' })).toBeVisible();

  // On the second paper: a skipped label match becomes a question with working space of its own.
  await batch.getByRole('button', { name: /misnumbered\.pdf/ }).click();
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await page.keyboard.press('v');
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
  let promoted = await worksheetLines(page);
  const at = (text: string) => promoted.find((l) => l.text === text)!;
  expect(at('Question 7').page > at('Find the derivative.').page || at('Question 7').y - at('Find the derivative.').y > 250).toBe(true);

  // Merging sub-parts at one boundary keeps the other boundaries split.
  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  await expect(panel.getByRole('switch', { name: 'Split at sub-parts' })).toBeChecked();
  await panel.getByRole('switch', { name: 'Split at (b)' }).click();
  await expect(panel.getByRole('switch', { name: 'Split at (b)' })).not.toBeChecked();
  await expect(panel.getByRole('switch', { name: 'Split at (c)' })).toBeChecked();
  await expect(panel.getByRole('switch', { name: 'Split at sub-parts' })).not.toBeChecked();
  await expectNoAxeViolations(page);
  promoted = await worksheetLines(page);
  // (a) and (b) now share one working space; (c) still has its own before it.
  expect([at('Define a queue.').page, at('Define a queue.').y - at('Define a stack.').y]).toEqual([at('Define a stack.').page, 30]);
  expect(at('Compare them.').page !== at('Define a queue.').page || at('Compare them.').y - at('Define a queue.').y > 30).toBe(true);

  // "Not a question" joins a question to the one before it.
  await page.getByRole('button', { name: 'Question 7', exact: true }).click();
  await panel.getByRole('button', { name: 'Not a question' }).click();
  await expect(panel).toContainText('Not a question: its content joins the question before it.');
  await expect(status).toHaveText('Question 7 · page 1 · 2 questions · 100%');
  await expect(page.getByRole('button', { name: 'This worksheet', exact: true })).toBeEnabled();

  // Leaving with edits asks first.
  await page.close({ runBeforeUnload: true });
  await expect.poll(() => asked).toEqual(['beforeunload']);
});
