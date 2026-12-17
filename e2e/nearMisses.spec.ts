import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

const pdf = (name: string, bytes: Uint8Array) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from(bytes) });
const paperWith = (pages: string[][]) =>
  makeSourcePdf({ pages: pages.map((texts) => ({ lines: texts.map((text, i) => ({ text, x: 72, y: 100 + i * 200 })) })) });

async function editOnTut3(page: Page) {
  await page.goto('/app');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose PDFs' }).click()]);
  await chooser.setFiles([pdf('tut3.pdf', await paperWith([['Qn 1. Define a set.', 'Qn 2. Prove it.'], ['Question 3* Bonus.']]))]);
  await page.getByRole('button', { name: 'Check tut3.pdf' }).click();
  await page.getByRole('button', { name: 'Try another rule set' }).click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode.getByRole('img', { name: 'tut3.pdf, page 2 of 2' })).toBeVisible();
  return mode;
}

test('a paper that finds no questions lists what Margin nearly matched, highlighted on the page, and each line points at its highlights', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await editOnTut3(page);
  const lines = mode.getByRole('button', { name: /^Margin saw/ });
  await expect(mode.getByText('No questions found.', { exact: true })).toBeVisible();
  await expect(lines).toHaveText(['Margin saw “Qn 1.” and 1 more like it on page 1.', 'Margin saw “Question 3*” on page 2.']);

  const highlights = mode.locator('[data-near-miss]');
  await expect(highlights).toHaveCount(3);
  for (const highlight of await highlights.all()) await expect(highlight).toBeAttached();
  const qn = mode.locator('[data-near-miss="0"]');
  const starred = mode.locator('[data-near-miss="1"]');
  await expect(qn).toHaveCount(2);

  await lines.first().hover();
  for (const highlight of await qn.all()) await expect(highlight).toHaveClass(/pointed/);
  await expect(starred).not.toHaveClass(/pointed/);

  await lines.nth(1).click();
  await expect(starred).toHaveClass(/pointed/);
  await expect(starred).toBeInViewport();
  await expect(qn.first()).not.toHaveClass(/pointed/);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);
});

test('with nothing a label word or symbol could fix, “Check the question labels” opens the label words', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await editOnTut3(page);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), mode.getByRole('button', { name: 'Choose a PDF…' }).click()]);
  await chooser.setFiles([pdf('notes.pdf', await paperWith([['1) Define a set.', '2) Prove it.']]))]);
  await expect(mode.getByRole('img', { name: 'notes.pdf, page 1 of 1' })).toBeVisible();

  await expect(mode.getByText('No questions found.', { exact: true })).toBeVisible();
  await expect(mode.locator('[data-near-miss]')).toHaveCount(0);
  await mode.getByRole('button', { name: 'Check the question labels' }).click();
  await expect(mode.getByRole('textbox', { name: 'Label words' })).toBeFocused();
});

test('with an advanced pattern, the line says the pattern doesn’t match and “Edit the pattern” opens it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await editOnTut3(page);
  await mode.getByRole('button', { name: /^Question labels/ }).click();
  await mode.getByText('Advanced pattern', { exact: true }).click();
  await mode.getByRole('textbox', { name: 'Regular expression' }).fill('Ex (\\d+)');
  await mode.getByText('Advanced pattern', { exact: true }).click();

  await expect(mode.getByRole('button', { name: 'Margin saw “Qn 1.” on page 1, but your pattern doesn’t match it.' })).toBeVisible();
  await expect(mode.locator('[data-near-miss]')).toHaveCount(1);
  await mode.getByRole('button', { name: 'Edit the pattern' }).click();
  await expect(mode.getByRole('textbox', { name: 'Regular expression' })).toBeFocused();
});

test('on a narrow screen each line has “Show it on the page”', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await editOnTut3(page);
  await page.setViewportSize({ width: 820, height: 1180 });
  await mode.getByRole('button', { name: 'Preview', exact: true }).click();
  const show = mode.getByRole('button', { name: 'Show it on the page' });
  await expect(show).toHaveCount(2);
  await show.nth(1).click();
  await expect(mode.locator('[data-near-miss="1"]')).toHaveClass(/pointed/);
  await expect(mode.locator('[data-near-miss="1"]')).toBeInViewport();
});

test('one tap adds a near-miss as a label, says what it finds now, Undo takes back only the latest fix, and Done saves the rest', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/app');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose PDFs' }).click()]);
  await chooser.setFiles([
    pdf('tut3.pdf', await paperWith([['Qn 1. Define a set.', 'Qn 2. Prove it.'], ['Question 3* Bonus.']])),
    pdf('notes.pdf', await paperWith([['1) Define a set.', '2) Prove it.']])),
  ]);
  await page.getByRole('button', { name: 'Check tut3.pdf' }).click();
  await page.getByRole('button', { name: 'Try another rule set' }).click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode.getByRole('img', { name: 'tut3.pdf, page 2 of 2' })).toBeVisible();
  const list = mode.getByRole('listitem');

  await mode.getByRole('button', { name: 'Add “Qn N.” as a label' }).click();
  await expect(list.first()).toHaveText('Added “Qn N.” as a label. Now finds 2 questions · 1 of 2 papers in your batch Undo');
  await expect(mode.getByRole('button', { name: 'Undo' })).toBeFocused();
  await expect(mode.getByText('No questions found.', { exact: true })).toBeHidden();
  await mode.getByRole('button', { name: /^Question labels/ }).click();
  await expect(mode.getByRole('textbox', { name: 'Label words' })).toHaveValue('Question, Qn');

  await mode.getByRole('button', { name: 'Add “Question N*” as a label' }).click();
  await expect(list).toHaveText(['Added “Qn N.” as a label.', 'Added “Question N*” as a label. Now finds 3 questions · 1 of 2 papers in your batch Undo']);
  await expect(mode.getByRole('group', { name: 'Labels look like' }).getByRole('button', { name: 'Remove Question 3*' })).toBeVisible();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await mode.getByRole('button', { name: 'Undo' }).click();
  await expect(list).toHaveText([/^Added “Qn N.” as a label. Now finds 2 questions/, /^Margin saw “Question 3\*” on page 2\./]);
  await expect(mode.getByRole('button', { name: 'Add “Question N*” as a label' })).toBeFocused();
  await expect(mode.getByRole('textbox', { name: 'Label words' })).toHaveValue('Question, Qn');
  await expect(mode.getByRole('group', { name: 'Labels look like' }).getByRole('button', { name: 'Remove Question 3*' })).toHaveCount(0);

  await mode.getByRole('combobox', { name: 'Paper to preview' }).selectOption({ label: 'notes.pdf' });
  await expect(mode.getByRole('img', { name: 'notes.pdf, page 1 of 1' })).toBeVisible();
  await expect(mode.getByText(/^Added/)).toHaveCount(0);

  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('alertdialog', { name: '1 paper in your batch would find no questions' }).getByRole('button', { name: 'Save anyway' }).click();
  await expect(mode).toHaveCount(0);
  await page.getByRole('button', { name: /^Rule set\s*Question N \(copy\)$/ }).click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  await mode.getByRole('button', { name: /^Question labels/ }).click();
  await expect(mode.getByRole('textbox', { name: 'Label words' })).toHaveValue('Question, Qn');
  await expect(mode.getByText(/^Added/)).toHaveCount(0);
});
