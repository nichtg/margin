import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { dropFiles, expectNoAxeViolations } from './support';

test('drop one paper and download its worksheet', async ({ page }) => {
  const paper = await makeSourcePdf({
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

  await page.goto('/app');
  await expectNoAxeViolations(page);

  await dropFiles(page, [{ name: 'calculus.pdf', bytes: paper }]);
  const link = page.getByRole('link', { name: 'Download Worksheet' });
  await expect(link).toBeVisible();
  await expectNoAxeViolations(page);

  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toBe('calculus.pdf');
  const worksheet = new Uint8Array(readFileSync(await download.path()));

  const text = (await readVisibleText(worksheet)).flatMap((p) => p.items.map((i) => i.text));
  expect(text).toEqual(['Question 1', 'Find the derivative of x squared.', 'Question 2', 'Integrate sin x.']);
});
