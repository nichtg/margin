import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { passwordProtect, truncate } from '../tests/fixtures/fileIssues';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { expectNoAxeViolations } from './support';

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
// Labelled "Q1", "Q2", which the Question N rule set doesn't match.
const qLabels = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Q1 Find the derivative of x squared.', x: 72, y: 100 },
          { text: 'Q2 Integrate sin x.', x: 72, y: 400 },
        ],
      },
    ],
  });

const pdf = (name: string, bytes: Uint8Array) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from(bytes) });

test('journey 2: a mixed batch: statuses, counts, failure cards, remove with Undo, the ZIP, and a new rule set for a paper', async ({ page }) => {
  await page.goto('/app');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose files' }).click()]);
  await chooser.setFiles([
    pdf('CS2040 AY23-24 Sem 1.pdf', await paper()),
    pdf('Scanned midterm.pdf', await makeSourcePdf({ pages: [scanPage, scanPage] })),
    pdf('Locked final.pdf', await passwordProtect(await paper())),
    pdf('Tutorial 4.pdf', await qLabels()),
    pdf('Torn tutorial.pdf', truncate(await paper())),
    pdf('CS2040 AY22-23 Sem 2.pdf', await paper()),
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

  // Editing a rule set from a paper Margin can't read previews the first readable one.
  const readout = page.getByRole('status').filter({ hasText: /^Finds/ });
  await page.getByRole('button', { name: /^Rule set\s*Question N$/ }).click();
  await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  const copy = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(copy.getByRole('img', { name: 'CS2040 AY23-24 Sem 1.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout).toHaveText('Finds 1 question');
  await copy.getByRole('button', { name: 'Cancel' }).click();
  await expect(copy).toHaveCount(0);

  const [unlocked] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Add the unlocked copy', exact: true }).click(),
  ]);
  await unlocked.setFiles([pdf('Unlocked final.pdf', await paper())]);
  await expect(batch.getByRole('status')).toHaveText(/3 ready\s*2 to check\s*1 can’t open/);

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download 3 of 6' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^margin-worksheets-\d{4}-\d{2}-\d{2}\.zip$/);
  const zip = await JSZip.loadAsync(readFileSync(await download.path()));
  expect(Object.keys(zip.files).sort()).toEqual(['CS2040 AY22-23 Sem 2.pdf', 'CS2040 AY23-24 Sem 1.pdf', 'Unlocked final.pdf']);

  // A paper with no questions found: a new rule set, previewed on that paper, re-runs the batch once done.
  await batch.getByRole('button', { name: /Tutorial 4\.pdf/ }).click();
  await page.getByRole('button', { name: 'Try another rule set' }).click();
  await page.getByRole('menuitem', { name: 'New', exact: true }).click();
  const mode = page.getByRole('main', { name: 'Edit “New rule set”' });
  await expect(mode.getByRole('group', { name: 'Preview on' }).getByRole('button', { name: 'Your paper' })).toHaveAttribute('aria-pressed', 'true');
  await expect(mode.getByRole('img', { name: 'Tutorial 4.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout).toHaveText('Finds no questions');
  // The picker lists only papers Margin can read.
  const picker = mode.getByRole('combobox', { name: 'Paper to preview' });
  await expect(picker.getByRole('option')).toHaveText(['CS2040 AY23-24 Sem 1.pdf', 'Unlocked final.pdf', 'Tutorial 4.pdf', 'CS2040 AY22-23 Sem 2.pdf']);
  await expectNoAxeViolations(page);
  await picker.selectOption({ label: 'CS2040 AY23-24 Sem 1.pdf' });
  await expect(readout).toHaveText('Finds 1 question');
  await picker.selectOption({ label: 'Tutorial 4.pdf' });
  await expect(readout).toHaveText('Finds no questions');

  await mode.getByRole('textbox', { name: 'Label words' }).fill('Q');
  await expect(readout).toHaveText('Finds 2 questions');
  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('button', { name: /Rule set\s*New rule set/ })).toBeVisible();
  await expect(batch.getByRole('button', { name: /Tutorial 4\.pdf.*2 questions/ })).toBeVisible();
});
