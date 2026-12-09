import { expect, test } from '@playwright/test';
import { SAMPLE_PAPER } from '../src/ui/landing/links';
import { expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

test('the sample address puts the sample paper in the Batch, processed like a dropped file, and a reload does not add it twice', async ({ page, baseURL }) => {
  await page.goto(SAMPLE_PAPER);

  await expect(page).toHaveURL(`${baseURL}/app`);
  await expect(page.getByRole('heading', { name: 'sample-paper.pdf' })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  const download = page.getByRole('button', { name: 'Download worksheet', exact: true });
  await expect(download).toBeEnabled();
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  expect(file.suggestedFilename()).toBe('sample-paper.pdf');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'sample-paper.pdf' })).toHaveCount(0);
});
