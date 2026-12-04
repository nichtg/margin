import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { dropFiles, expectNoAxeViolations } from './support';

const twoQuestions = () =>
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

// Downloads the one worksheet and counts its pages.
async function worksheetPages(page: Page): Promise<number> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download worksheet', exact: true }).click()]);
  return (await readVisibleText(new Uint8Array(readFileSync(await download.path())))).length;
}

test('working space set before the drop, then changed in the right panel, rebuilds the worksheet', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('radio', { name: 'Own page' }).click();
  await expect(page.getByRole('radio', { name: 'Own page' })).toHaveAttribute('aria-checked', 'true');

  await dropFiles(page, [{ name: 'calculus.pdf', bytes: await twoQuestions() }]);
  const panel = page.getByRole('region', { name: 'Batch settings' });
  await expect(panel.getByRole('status')).toHaveText('Applies to this worksheet. Changing a setting rebuilds it.');
  await expect(panel.getByRole('radio', { name: 'Own page' })).toHaveAttribute('aria-checked', 'true');
  await expectNoAxeViolations(page);
  const ownPage = await worksheetPages(page);

  await panel.getByRole('radio', { name: '¼ page' }).click();
  await expect(panel.getByRole('status')).toHaveText('Applies to this worksheet. Changing a setting rebuilds it.');
  await expect(page.getByRole('button', { name: 'Download worksheet', exact: true })).toBeEnabled();
  const quarterPage = await worksheetPages(page);

  expect(ownPage).toBe(2);
  expect(quarterPage).toBe(1);
});
