import { expect, test } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectNoAxeViolations } from './support';

const paperWithQLabels = () =>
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

test('the rule set chip menu duplicates, edits and deletes a rule set, asking before Delete', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Rule set: Question N' }).click();
  await expect(page.getByRole('menu', { name: 'Rule sets' })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit “Question N (copy)”' });
  await expect(editor).toBeVisible();
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Rule set: Question N (copy)' })).toBeVisible();

  await page.getByRole('button', { name: 'Rule set: Question N (copy)' }).click();
  await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Delete “Question N (copy)”?' });
  await expect(confirm).toBeVisible();
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await expectNoAxeViolations(page);

  await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(confirm).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Rule set: Question N' })).toBeVisible();
});

test('a paper with no questions found re-runs with another rule set picked from the chip', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'tutorial.pdf', bytes: await paperWithQLabels() }]);
  const tryAnother = page.getByRole('button', { name: 'Try another rule set' });
  await expect(tryAnother).toBeVisible();

  await tryAnother.click();
  await page.getByRole('menuitemradio', { name: 'QN' }).click();

  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  await expect(page.getByRole('button', { name: /Rule set\s*QN/ })).toBeVisible();
  await expectNoAxeViolations(page);
});
