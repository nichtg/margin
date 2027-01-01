import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { passwordProtect } from '../tests/fixtures/fileIssues';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

const paper = () => makeSourcePdf({ pages: [{ lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'Find the derivative.', x: 72, y: 130 }] }] });
const scanPage = { images: [{ x: 0, y: 0, width: 595, height: 842 }] };

test('journey 5: mark questions by hand on a scanned paper, undo a change, then Looks right moves it to Ready', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [
    { name: 'Scanned midterm.pdf', bytes: await makeSourcePdf({ pages: [scanPage, scanPage] }) },
    { name: 'Tutorial 1.pdf', bytes: await paper() },
  ]);

  await expect(page.getByRole('heading', { name: '2 papers 1 ready 1 needs a check' })).toBeVisible();
  await page.getByRole('button', { name: 'Check Scanned midterm.pdf' }).click();
  const batch = page.getByRole('complementary', { name: 'Batch' });
  await expect(page.getByRole('heading', { name: 'This paper is a scan' })).toBeVisible();

  await page.getByRole('button', { name: 'Mark questions', exact: true }).first().click();
  const editor = page.getByRole('region', { name: 'Question editor' });
  await expect(editor.getByRole('button', { name: 'Done marking questions' })).toHaveText('Done');
  await expect(editor.getByRole('button', { name: 'Mark questions' })).toHaveCount(0);
  const line = page.getByRole('slider', { name: 'Where to mark a question' });
  await expect(line).toBeVisible();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  const sheet = (await page.locator('[data-page="1"]').boundingBox())!;
  await page.mouse.move(sheet.x + sheet.width / 2, sheet.y + sheet.height * 0.1);
  await expect(line).toHaveText('Question 1 starts');
  await page.mouse.click(sheet.x + sheet.width / 2, sheet.y + sheet.height * 0.1);
  await expect(batch.getByRole('status')).toHaveText(/1 ready\s*1 needs a check/);
  await expect(page.getByRole('button', { name: 'Question 1', exact: true })).toBeVisible();

  await line.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowDown');
  await expect(line).toHaveText('Question 1 ends·Question 2 starts');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Question 2', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download 1 of 2' })).toBeEnabled();

  await page.keyboard.press('q');
  await expect(editor.getByRole('button', { name: 'Mark questions' })).toBeVisible();
  await expect(editor.getByRole('button', { name: 'Done marking questions' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  const panel = page.getByRole('complementary', { name: 'Selected question' });
  await expect(panel.getByText('Marked by hand. You can rename it.')).toBeVisible();
  await panel.getByRole('textbox', { name: 'Question name' }).fill('Question 3');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Question 3', exact: true })).toBeVisible();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await page.keyboard.press('ControlOrMeta+z');
  await expect(page.getByRole('button', { name: 'Question 2', exact: true })).toBeVisible();
  await panel.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Question 2', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Question 1', exact: true })).toBeVisible();
  await expect(batch.getByRole('status')).toHaveText(/1 ready\s*1 needs a check/);

  const check = page.getByRole('group', { name: 'Needs a check' });
  const [dot, label] = [(await check.locator('.dot').boundingBox())!, (await check.getByText('Needs a check').boundingBox())!];
  expect(label.x - (dot.x + dot.width)).toBe(8);
  await page.getByRole('button', { name: 'Looks right' }).click();
  await expect(batch.getByRole('status')).toHaveText(/2 ready/);
  await expect(batch.getByRole('heading', { level: 3 })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Looks right' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download 2 worksheets' })).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download 2 worksheets' }).click()]);
  const zip = await JSZip.loadAsync(readFileSync(await download.path()));
  expect(Object.keys(zip.files).sort()).toEqual(['Scanned midterm.pdf', 'Tutorial 1.pdf']);
});

test('Ctrl/⌘+Z restores a removal while its Undo message shows, and steps back through the open paper’s changes otherwise', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [
    { name: 'Scanned midterm.pdf', bytes: await makeSourcePdf({ pages: [scanPage] }) },
    { name: 'Locked final.pdf', bytes: await passwordProtect(await paper()) },
  ]);
  await page.getByRole('button', { name: 'Check Scanned midterm.pdf' }).click();
  await page.getByRole('button', { name: 'Mark questions', exact: true }).first().click();
  const sheet = (await page.locator('[data-page="1"]').boundingBox())!;
  await page.mouse.click(sheet.x + sheet.width / 2, sheet.y + sheet.height * 0.1);
  await expect(page.getByRole('button', { name: 'Question 1', exact: true })).toBeVisible();

  const batch = page.getByRole('complementary', { name: 'Batch' });
  const scan = batch.getByRole('button', { name: /Scanned midterm\.pdf/ });
  await expect(scan).toContainText('1 question · marked by hand');
  await batch.getByRole('button', { name: /Locked final\.pdf/ }).click();
  await page.getByRole('button', { name: 'Remove from batch' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Removed' })).toBeVisible();

  await page.keyboard.press('ControlOrMeta+z');
  await expect(page.getByRole('status').filter({ hasText: 'Removed' })).toHaveCount(0);
  await expect(batch.getByRole('button', { name: /Locked final\.pdf/ })).toBeVisible();
  await expect(scan).toContainText('1 question · marked by hand');

  await scan.click();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(scan).toContainText('No text Margin can read.');
});

test('marks a new question start on a paper whose questions Margin found, straight from the worksheet, and undoes it', async ({ page }) => {
  await page.goto('/app');
  const loops = await makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Trace the for loop below.', x: 72, y: 130 },
          { text: 'Now rewrite it as a while loop.', x: 72, y: 300 },
          { text: 'Question 2', x: 72, y: 500 },
          { text: 'Explain what break does.', x: 72, y: 530 },
        ],
      },
    ],
  });
  await dropFiles(page, [
    { name: 'Loops.pdf', bytes: loops },
    { name: 'Scanned midterm.pdf', bytes: await makeSourcePdf({ pages: [scanPage] }) },
  ]);
  await page.getByRole('button', { name: 'Open Loops.pdf' }).click();
  const editor = page.getByRole('region', { name: 'Question editor' });
  await expect(editor.getByRole('button', { name: 'Worksheet', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press('q');
  await expect(editor.getByRole('button', { name: 'Source PDF' })).toHaveAttribute('aria-pressed', 'true');
  await expect(editor.getByRole('button', { name: 'Done marking questions' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Question 2', exact: true })).toBeVisible();
  await expectNoAxeViolations(page);

  const sheet = (await page.locator('[data-page="1"]').boundingBox())!;
  await page.mouse.move(sheet.x + sheet.width / 2, sheet.y + sheet.height * (285 / 842));
  await expect(page.getByRole('slider', { name: 'Where to mark a question' })).toHaveText('Question 1 ends·Question 1(a) starts');
  await page.mouse.click(sheet.x + sheet.width / 2, sheet.y + sheet.height * (285 / 842));
  await expect(page.getByRole('button', { name: 'Question 1(a)', exact: true })).toBeVisible();
  const batch = page.getByRole('complementary', { name: 'Batch' });
  await expect(batch.getByRole('button', { name: /Loops\.pdf/ })).toContainText('3 questions');
  await expect(batch.getByRole('status')).toHaveText(/1 ready\s*1 needs a check/);

  await page.keyboard.press('ControlOrMeta+z');
  await expect(page.getByRole('button', { name: 'Question 1(a)', exact: true })).toHaveCount(0);
  await expect(batch.getByRole('button', { name: /Loops\.pdf/ })).toContainText('2 questions');
  await page.keyboard.press('Escape');
  await expect(editor.getByRole('button', { name: 'Mark questions' })).toBeVisible();

  await batch.getByRole('button', { name: /Scanned midterm\.pdf/ }).click();
  await expect(editor.getByRole('button', { name: 'Worksheet', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(editor.getByRole('button', { name: 'Worksheet', exact: true })).toHaveAttribute('title', 'No worksheet yet. Mark the questions first.');
});

test('Done and Mark questions swap colours in the same frame as their words, so the old button never seems to come back', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [
    { name: 'Scanned midterm.pdf', bytes: await makeSourcePdf({ pages: [scanPage] }) },
    { name: 'Tutorial 1.pdf', bytes: await paper() },
  ]);
  await page.getByRole('button', { name: 'Check Scanned midterm.pdf' }).click();
  await page.getByRole('button', { name: 'Mark questions', exact: true }).first().click();
  const editor = page.getByRole('region', { name: 'Question editor' });
  const mark = editor.locator('.tools .mark');

  for (const [from, to] of [
    ['Done', 'Mark questions'],
    ['Mark questions', 'Done'],
  ]) {
    await expect(mark).toHaveText(from);
    const awayFromTheButton = { x: 0, y: 0 };
    await page.mouse.move(awayFromTheButton.x, awayFromTheButton.y);
    const [first, settled] = await mark.evaluate(async (button: HTMLElement) => {
      const colours = () => `${getComputedStyle(button).backgroundColor} ${getComputedStyle(button).color}`;
      button.click();
      await new Promise(requestAnimationFrame);
      const firstFrame = colours();
      const longerThanAnyTransition = 1000;
      await new Promise((done) => setTimeout(done, longerThanAnyTransition));
      return [firstFrame, colours()];
    });
    await expect(mark).toHaveText(to);
    expect(first).toBe(settled);
  }
});

test('marks made in quick succession on a scan give one question each, ending where the next one starts', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'Scanned midterm.pdf', bytes: await makeSourcePdf({ pages: [scanPage] }) }]);
  await page.getByRole('button', { name: 'Check Scanned midterm.pdf' }).click();
  await page.getByRole('button', { name: 'Mark questions', exact: true }).first().click();
  const sheet = page.locator('[data-page="1"]');
  await expect(sheet).toBeVisible();

  await sheet.evaluate((pageElement) => {
    const { left, top, width, height } = pageElement.getBoundingClientRect();
    for (const fraction of [0.1, 0.1, 0.3]) {
      const clientX = left + width / 2;
      const clientY = top + height * fraction;
      document.elementFromPoint(clientX, clientY)!.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX, clientY, detail: 1 }));
    }
  });

  const questions = page.getByRole('button', { name: /^Question \d$/ });
  await expect(questions).toHaveCount(2);
  const [first, second] = [(await questions.nth(0).boundingBox())!, (await questions.nth(1).boundingBox())!];
  expect(Math.abs(first.y + first.height - second.y)).toBeLessThan(1);

  const editor = page.getByRole('region', { name: 'Question editor' });
  await expect(editor.getByRole('status').locator('span').first()).toContainText('2 questions');
  await editor.getByRole('button', { name: 'Worksheet', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Worksheet pages' }).getByRole('img')).toHaveCount(2);
});

test('a question can be named straight after it is marked, and emptying the name brings the numbered one back', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'Scanned midterm.pdf', bytes: await makeSourcePdf({ pages: [scanPage] }) }]);
  await page.getByRole('button', { name: 'Check Scanned midterm.pdf' }).click();
  await page.getByRole('button', { name: 'Mark questions', exact: true }).first().click();
  const sheet = (await page.locator('[data-page="1"]').boundingBox())!;
  await page.mouse.click(sheet.x + sheet.width / 2, sheet.y + sheet.height * 0.1);
  await page.keyboard.press('q');
  await page.getByRole('button', { name: 'Question 1', exact: true }).click();

  const name = page.getByRole('textbox', { name: 'Question name' });
  await name.fill('Section B');
  await name.press('Enter');
  await expect(page.getByRole('button', { name: 'Section B', exact: true })).toBeVisible();
  await name.fill('');
  await name.press('Enter');
  await expect(name).toHaveValue('Question 1');
  await name.fill('');
  await name.press('Enter');
  await expect(name).toHaveValue('Question 1');
});
