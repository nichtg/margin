import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { passwordProtect, truncate } from '../tests/fixtures/fileIssues';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectNoAxeViolations } from './support';

const paper = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative of x squared.', x: 72, y: 130 },
        ],
      },
    ],
  });
const scanPage = { images: [{ x: 0, y: 0, width: 595, height: 842 }] };
const notes = () => makeSourcePdf({ pages: [{ lines: [{ text: 'Tutorial 4: Graphs', x: 72, y: 100 }] }] });

test('a mixed batch: statuses, counts, failure cards, remove with Undo, and the ZIP', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [
    { name: 'CS2040 AY23-24 Sem 1.pdf', bytes: await paper() },
    { name: 'Scanned midterm.pdf', bytes: await makeSourcePdf({ pages: [scanPage, scanPage] }) },
    { name: 'Locked final.pdf', bytes: await passwordProtect(await paper()) },
    { name: 'Tutorial 4.pdf', bytes: await notes() },
    { name: 'Torn tutorial.pdf', bytes: truncate(await paper()) },
    { name: 'CS2040 AY22-23 Sem 2.pdf', bytes: await paper() },
  ]);

  const batch = page.getByRole('complementary', { name: 'Batch' });
  await expect(batch.getByRole('status')).toHaveText(/2 ready\s*2 to check\s*2 can’t open/);
  await expect(batch.getByRole('heading', { level: 3 })).toHaveText(['To check', 'Can’t open', 'Ready']);
  await expect(page.getByRole('button', { name: 'Download 2 of 6' })).toBeVisible();
  await expect(batch.getByText('Download skips 2 papers until their questions are marked, and 2 files Margin can’t open.')).toBeVisible();

  // A paper to check shows its card beside its readable pages.
  await batch.getByRole('button', { name: /Scanned midterm\.pdf/ }).click();
  await expect(page.getByRole('heading', { name: 'This paper is a scan' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Pages of Scanned midterm.pdf' }).getByRole('img', { name: 'Page 2 of 2' })).toBeVisible();
  await expectNoAxeViolations(page);

  await batch.getByRole('button', { name: /Locked final\.pdf/ }).click();
  await expect(page.getByRole('heading', { name: 'This PDF has a password' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add the unlocked copy', exact: true })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole('button', { name: 'Remove from batch' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Removed' })).toContainText('Removed Locked final.pdf.');
  await expect(batch.getByRole('status')).toHaveText(/2 ready\s*2 to check\s*1 can’t open/);
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(batch.getByRole('status')).toHaveText(/2 ready\s*2 to check\s*2 can’t open/);
  await expect(page.getByRole('heading', { name: 'This PDF has a password' })).toBeVisible();

  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Add the unlocked copy', exact: true }).click(),
  ]);
  await chooser.setFiles([{ name: 'Unlocked final.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await paper()) }]);
  await expect(batch.getByRole('status')).toHaveText(/3 ready\s*2 to check\s*1 can’t open/);

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download 3 of 6' }).click()]);
  const zip = await JSZip.loadAsync(readFileSync(await download.path()));
  expect(Object.keys(zip.files).sort()).toEqual(['CS2040 AY22-23 Sem 2.pdf', 'CS2040 AY23-24 Sem 1.pdf', 'Unlocked final.pdf']);
});
