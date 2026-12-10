import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

const paper = () => makeSourcePdf({ pages: [{ lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'Find the derivative.', x: 72, y: 130 }] }] });
const scanPage = { images: [{ x: 0, y: 0, width: 595, height: 842 }] };

test('journey 5: mark questions by hand on a scanned paper, then it moves to Ready', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [
    { name: 'Scanned midterm.pdf', bytes: await makeSourcePdf({ pages: [scanPage, scanPage] }) },
    { name: 'Tutorial 1.pdf', bytes: await paper() },
  ]);

  await expect(page.getByRole('heading', { name: '2 papers · 1 ready · 1 needs a check' })).toBeVisible();
  await page.getByRole('button', { name: 'Check Scanned midterm.pdf' }).click();
  const batch = page.getByRole('complementary', { name: 'Batch' });
  await expect(page.getByRole('heading', { name: 'This paper is a scan' })).toBeVisible();

  await page.getByRole('button', { name: 'Mark questions', exact: true }).first().click();
  const editor = page.getByRole('region', { name: 'Editor' });
  await expect(editor.getByRole('button', { name: 'Mark questions' })).toHaveAttribute('aria-pressed', 'true');
  const line = page.getByRole('slider', { name: 'Where to mark a question' });
  await expect(line).toBeVisible();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  const sheet = (await page.locator('[data-page="1"]').boundingBox())!;
  await page.mouse.click(sheet.x + sheet.width / 2, sheet.y + sheet.height * 0.1);
  await expect(batch.getByRole('status')).toHaveText(/2 ready/);
  await expect(page.getByRole('button', { name: 'Question 1', exact: true })).toBeVisible();

  await line.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Question 2', exact: true })).toBeVisible();
  await expect(batch.getByRole('heading', { level: 3 })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download 2 worksheets' })).toBeEnabled();

  await page.keyboard.press('q');
  await expect(editor.getByRole('button', { name: 'Mark questions' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  const panel = page.getByRole('complementary', { name: 'Selected question' });
  await expect(panel.getByText('Marked by hand. You can rename it.')).toBeVisible();
  await panel.getByRole('textbox', { name: 'Question name' }).fill('Question 3');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Question 3', exact: true })).toBeVisible();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await expect(page.getByRole('button', { name: 'Download 2 worksheets' })).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download 2 worksheets' }).click()]);
  const zip = await JSZip.loadAsync(readFileSync(await download.path()));
  expect(Object.keys(zip.files).sort()).toEqual(['Scanned midterm.pdf', 'Tutorial 1.pdf']);
});
