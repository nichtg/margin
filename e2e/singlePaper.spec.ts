import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { dropFiles, expectNoAxeViolations } from './support';

const calculus = () =>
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

// Clicks a download button and returns the saved file's name and bytes.
async function downloadFrom(page: Page, name: string): Promise<{ name: string; bytes: Uint8Array }> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name, exact: true }).click()]);
  return { name: download.suggestedFilename(), bytes: new Uint8Array(readFileSync(await download.path())) };
}

test('drop one paper and download its worksheet', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();
  await expect(page.getByText('Your PDFs are never sent to us.')).toBeVisible();
  await expectNoAxeViolations(page);

  await dropFiles(page, [{ name: 'calculus.pdf', bytes: await calculus() }]);

  // A batch of one folds the batch list away, and the worksheet's page fills the canvas.
  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Batch' })).toHaveCount(0);
  await expectNoAxeViolations(page);

  const worksheet = await downloadFrom(page, 'Download worksheet');
  expect(worksheet.name).toBe('calculus.pdf');
  const text = (await readVisibleText(worksheet.bytes)).flatMap((p) => p.items.map((i) => i.text));
  expect(text).toEqual(['Question 1', 'Find the derivative of x squared.', 'Question 2', 'Integrate sin x.']);
});

test('choose papers with the button, then download the batch as a ZIP', async ({ page }) => {
  await page.goto('/app');

  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose files' }).click()]);
  await chooser.setFiles([
    { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await calculus()) },
    { name: 'b.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await calculus()) },
  ]);

  await expect(page.getByRole('complementary', { name: 'Batch' }).getByText('2 ready')).toBeVisible();
  await expectNoAxeViolations(page);

  const zip = await downloadFrom(page, 'Download 2 worksheets');
  expect(zip.name).toMatch(/^margin-worksheets-\d{4}-\d{2}-\d{2}\.zip$/);
});
