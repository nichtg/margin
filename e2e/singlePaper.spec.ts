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

// Downloads the one worksheet and returns its file name and the text on each of its pages.
async function downloadWorksheet(page: Page): Promise<{ name: string; pages: string[][] }> {
  const button = page.getByRole('button', { name: 'Download worksheet', exact: true });
  await expect(button).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const pages = await readVisibleText(new Uint8Array(readFileSync(await download.path())));
  return { name: download.suggestedFilename(), pages: pages.map((p) => p.items.map((i) => i.text)) };
}

test('journey 1: drop one paper and download its worksheet, then change the working space', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();
  await expect(page.getByText('Your PDFs are never sent to us.')).toBeVisible();
  await expectNoAxeViolations(page);

  // Working space chosen before the drop applies to the first batch.
  await page.getByRole('radio', { name: 'Own page' }).click();
  await expect(page.getByRole('radio', { name: 'Own page' })).toHaveAttribute('aria-checked', 'true');

  await dropFiles(page, [{ name: 'calculus.pdf', bytes: await calculus() }]);

  // A batch of one folds the batch list away, and the worksheet's page fills the canvas.
  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Batch' })).toHaveCount(0);
  const settings = page.getByRole('region', { name: 'Batch settings' });
  await expect(settings.getByRole('status')).toHaveText('Applies to this worksheet. Changing a setting rebuilds it.');
  await expect(settings.getByRole('radio', { name: 'Own page' })).toHaveAttribute('aria-checked', 'true');
  await expectNoAxeViolations(page);

  const ownPage = await downloadWorksheet(page);
  expect(ownPage.name).toBe('calculus.pdf');
  expect(ownPage.pages).toEqual([
    ['Question 1', 'Find the derivative of x squared.'],
    ['Question 2', 'Integrate sin x.'],
  ]);

  // Changing a setting in the right panel rebuilds the worksheet.
  await settings.getByRole('radio', { name: '¼ page' }).click();
  await expect(settings.getByRole('status')).toHaveText('Applies to this worksheet. Changing a setting rebuilds it.');
  const quarterPage = await downloadWorksheet(page);
  expect(quarterPage.pages).toEqual([['Question 1', 'Find the derivative of x squared.', 'Question 2', 'Integrate sin x.']]);
});
