import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { dropFiles, expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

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

async function downloadWorksheet(page: Page): Promise<{ name: string; pages: string[][] }> {
  const button = page.getByRole('button', { name: 'Download worksheet', exact: true });
  await expect(button).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const pages = await readVisibleText(new Uint8Array(readFileSync(await download.path())));
  return { name: download.suggestedFilename(), pages: pages.map((p) => p.items.map((i) => i.text)) };
}

test('journey 1: drop one paper and download its worksheet from the set-up card, then open it and change the working space', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();
  await expect(page.getByText('Your PDFs are never sent to us.')).toBeVisible();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  const tiles = page.getByRole('button', { name: /Working space ¼ page Style Blank Cover page Kept Change/ });
  await tiles.click();
  await page.getByRole('radio', { name: 'Own page' }).click();
  await expect(page.getByRole('radio', { name: 'Own page' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: /Working space/ })).toHaveCount(0);
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('button', { name: /Working space Own page/ })).toBeFocused();

  await dropFiles(page, [{ name: 'calculus.pdf', bytes: await calculus() }]);

  const open = page.getByRole('button', { name: 'Open calculus.pdf' });
  await expect(open).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();
  await expect(page.locator('#download-why')).toHaveText('1 worksheet as a PDF.');
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  const ownPage = await downloadWorksheet(page);
  expect(ownPage.name).toBe('calculus.pdf');
  expect(ownPage.pages).toEqual([
    ['Question 1', 'Find the derivative of x squared.'],
    ['Question 2', 'Integrate sin x.'],
  ]);

  await open.click();
  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Batch' })).toHaveCount(0);
  const settings = page.getByRole('region', { name: 'Batch settings' });
  await expect(settings.getByRole('status')).toHaveText('Applies to this worksheet. Changing a setting rebuilds it.');
  await expect(settings.getByRole('radio', { name: 'Own page' })).toHaveAttribute('aria-checked', 'true');
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await settings.getByRole('radio', { name: '¼ page' }).click();
  await expect(settings.getByRole('status')).toHaveText('Applies to this worksheet. Changing a setting rebuilds it.');
  const quarterPage = await downloadWorksheet(page);
  expect(quarterPage.pages).toEqual([['Question 1', 'Find the derivative of x squared.', 'Question 2', 'Integrate sin x.']]);
});
