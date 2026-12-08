import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './support';

test('journey 7: a student with no PDF to hand tries Margin on the sample paper from the landing page', async ({ page, baseURL }) => {
  await page.goto('/');
  const cta = page.locator('#top').getByRole('link', { name: 'Make a worksheet' });
  const sample = page.getByRole('link', { name: 'Try it with a sample paper' });
  await expect(sample).toBeVisible();
  await expect(sample).toHaveAttribute('href', '/app#sample');
  const [ctaBox, sampleBox] = [await cta.boundingBox(), await sample.boundingBox()];
  expect(sampleBox!.y).toBeGreaterThanOrEqual(ctaBox!.y + ctaBox!.height);

  await sample.click();

  await expect(page).toHaveURL(`${baseURL}/app`);
  await expect(page.getByRole('heading', { name: 'sample-paper.pdf' })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  const download = page.getByRole('button', { name: 'Download worksheet', exact: true });
  await expect(download).toBeEnabled();
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  expect(file.suggestedFilename()).toBe('sample-paper.pdf');
  await expectNoAxeViolations(page);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'sample-paper.pdf' })).toHaveCount(0);
});

test('the sample address is not taken for a Share Link', async ({ page, baseURL }) => {
  await page.goto('/app#sample');

  await expect(page.getByRole('heading', { name: 'sample-paper.pdf' })).toBeVisible();
  await expect(page).toHaveURL(`${baseURL}/app`);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
