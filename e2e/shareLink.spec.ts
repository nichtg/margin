import { expect, test } from '@playwright/test';
import { encodeShareLink } from '../src/ruleSets/codec';
import { starterRuleSets } from '../src/ruleSets/starters';
import { expectNoAxeViolations } from './support';

test('a Share Link to the landing page opens the tool and imports its Rule Set', async ({ page, baseURL }) => {
  const shared = { ...structuredClone(starterRuleSets[0]), name: 'CS2040 Tutorials' };
  const link = await encodeShareLink(shared, `${baseURL}/`);

  await page.goto(link);

  await expect(page).toHaveURL(`${baseURL}/app`);
  await expect(page.getByRole('heading', { name: 'A Rule Set was shared with you' })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole('button', { name: 'Save my copy' }).click();
  await expect(page.getByRole('combobox', { name: 'Rule Set' }).locator('option:checked')).toHaveText('CS2040 Tutorials');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'A Rule Set was shared with you' })).toHaveCount(0);
});

test('the landing page keeps other fragments', async ({ page, baseURL }) => {
  await page.goto('/#how-it-works');

  await expect(page).toHaveURL(`${baseURL}/#how-it-works`);
  await expect(page.getByRole('link', { name: 'Open Margin' })).toHaveAttribute('href', '/app');
  await expectNoAxeViolations(page);
});
