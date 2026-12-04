import { expect, test } from '@playwright/test';
import { encodeShareLink } from '../src/ruleSets/codec';
import { starterRuleSets } from '../src/ruleSets/starters';
import { expectNoAxeViolations, settleLanding } from './support';

test('a Share Link to the landing page opens the tool and imports its Rule Set', async ({ page, baseURL }) => {
  const shared = { ...structuredClone(starterRuleSets[0]), name: 'CS2040 Tutorials' };
  const link = await encodeShareLink(shared, `${baseURL}/`);

  await page.goto(link);

  await expect(page).toHaveURL(`${baseURL}/app`);
  const dialog = page.getByRole('dialog', { name: 'A rule set was shared with you' });
  await expect(dialog).toBeVisible();
  await expectNoAxeViolations(page);

  await dialog.getByRole('button', { name: 'Save my copy' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Rule set: CS2040 Tutorials' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Rule set: CS2040 Tutorials' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the landing page keeps other fragments', async ({ page, baseURL }) => {
  await page.goto('/#how-it-works');

  await expect(page).toHaveURL(`${baseURL}/#how-it-works`);
  await expect(page.getByRole('link', { name: 'Open Margin' })).toHaveAttribute('href', '/app');
  await settleLanding(page);
  await expectNoAxeViolations(page);
});
