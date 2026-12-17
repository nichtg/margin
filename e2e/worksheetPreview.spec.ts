import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectNoAxeViolations } from './support';

const paper = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find x.', x: 72, y: 130 },
          { text: 'Question 2', x: 72, y: 300 },
          { text: 'Find y.', x: 72, y: 330 },
        ],
      },
    ],
  });

async function openTheEditor(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/app');
  await dropFiles(page, [{ name: 'Midterm.pdf', bytes: await paper() }]);
  await expect(page.getByRole('heading', { name: '1 paper 1 ready' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode.getByRole('status').filter({ hasText: 'Finds 2 questions' })).toBeVisible();
  await mode.getByRole('button', { name: /^Worksheet defaults/ }).click();
  return mode;
}

const spaceSize = (page: Page) =>
  page.getByRole('radiogroup', {
    name: 'Space under each question or sub-part',
  });

test('a Working Space change offers the worksheet, which shows each labelled Working Space, and changed ones flash', async ({ page }) => {
  const mode = await openTheEditor(page);
  const views = mode.getByRole('group', { name: 'Preview shows' });
  await expect(views.getByRole('button', { name: 'Questions found' })).toHaveAttribute('aria-pressed', 'true');

  await spaceSize(page).getByRole('radio', { name: '2 pages' }).click();
  await expect(mode.getByText('Space under each question or sub-part changes the worksheet, not what Margin finds.')).toBeVisible();
  await mode.getByRole('button', { name: 'Show the worksheet' }).click();

  await expect(views.getByRole('button', { name: 'Worksheet' })).toHaveAttribute('aria-pressed', 'true');
  await expect(mode.getByRole('status').filter({ hasText: '2 working spaces' })).toBeVisible();
  await expect(mode.getByText('Working space · 1', { exact: true })).toBeVisible();
  await expect(mode.getByText('Working space is blank here: lined or grid is chosen in batch settings.', { exact: false })).toBeVisible();
  await expect(mode.getByRole('img', { name: /^Worksheet page \d+ of 4$/ })).toHaveCount(4);
  await expectNoAxeViolations(page);

  await spaceSize(page).getByRole('radio', { name: '¼ page' }).click();
  await expect(mode.getByRole('img', { name: /^Worksheet page \d+ of 1$/ })).toHaveCount(1);
  await expect(
    mode.getByText('changes the worksheet, not what Margin finds', {
      exact: false,
    }),
  ).toHaveCount(0);
  const flashing = mode.locator('.space.flash');
  await expect(flashing.first()).toBeAttached();
  expect(await flashing.first().evaluate((el) => getComputedStyle(el).animationName)).not.toBe('none');
});

test('with reduced motion, changed Working Spaces do not flash', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const mode = await openTheEditor(page);
  await mode.getByRole('group', { name: 'Preview shows' }).getByRole('button', { name: 'Worksheet' }).click();

  await spaceSize(page).getByRole('radio', { name: '2 pages' }).click();
  const flashing = mode.locator('.space.flash');
  await expect(flashing.first()).toBeAttached();
  expect(await flashing.first().evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});
