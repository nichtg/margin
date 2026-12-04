import { expect, test, type Page } from '@playwright/test';
import { passwordProtect } from '../tests/fixtures/fileIssues';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectNoAxeViolations } from './support';

// A one-page paper with the given number of "Question N" labels.
const paperWith = (questions: number) =>
  makeSourcePdf({
    pages: [{ lines: Array.from({ length: questions }, (_, i) => ({ text: `Question ${i + 1} Find x.`, x: 72, y: 100 + i * 150 })) }],
  });
const notes = () => makeSourcePdf({ pages: [{ lines: [{ text: 'Tutorial 4: Graphs', x: 72, y: 100 }] }] });

const readout = (page: Page) => page.getByRole('status').filter({ hasText: /^Finds/ });

async function duplicateRuleSet(page: Page, chip: RegExp) {
  await page.getByRole('button', { name: chip }).click();
  await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  return page.getByRole('main', { name: 'Edit “Question N (copy)”' });
}

test('before any drop, Your paper previews a chosen PDF without adding it to the batch', async ({ page }) => {
  await page.goto('/app');
  const mode = await duplicateRuleSet(page, /^Rule set: Question N$/);
  const source = mode.getByRole('group', { name: 'Preview on' });
  await expect(source.getByRole('button', { name: 'Sample paper' })).toHaveAttribute('aria-pressed', 'true');
  await expect(readout(page)).toHaveText('Finds 5 questions · 7 sub-parts');

  await source.getByRole('button', { name: 'Your paper' }).click();
  await expect(mode.getByRole('heading', { name: 'Preview on one of your PDFs' })).toBeVisible();
  await expect(readout(page)).toHaveCount(0);
  await expectNoAxeViolations(page);

  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), mode.getByRole('button', { name: 'Choose a PDF…' }).click()]);
  await chooser.setFiles([{ name: 'MA1521 Tutorial 3.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await paperWith(3)) }]);
  await expect(mode.getByRole('img', { name: 'MA1521 Tutorial 3.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout(page)).toHaveText('Finds 3 questions');
  await expect(mode.getByText('Only for this preview. It isn’t added to your batch.')).toBeVisible();
  await expectNoAxeViolations(page);

  const [another] = await Promise.all([page.waitForEvent('filechooser'), mode.getByRole('button', { name: 'Choose another…' }).click()]);
  await another.setFiles([{ name: 'Tutorial 4.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await notes()) }]);
  await expect(mode.getByRole('img', { name: 'Tutorial 4.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout(page)).toHaveText('Finds no questions');

  await source.getByRole('button', { name: 'Sample paper' }).click();
  await expect(readout(page)).toHaveText('Finds 5 questions · 7 sub-parts');
  await source.getByRole('button', { name: 'Your paper' }).click();
  await expect(readout(page)).toHaveText('Finds no questions');

  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(mode).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Batch' })).toHaveCount(0);
});

test('Edit from the workspace starts on the selected paper, or the first readable one, and the picker switches papers', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [
    { name: 'Locked final.pdf', bytes: await passwordProtect(await paperWith(2)) },
    { name: 'CS2040 AY23-24 Sem 1.pdf', bytes: await paperWith(2) },
    { name: 'Tutorial 4.pdf', bytes: await notes() },
    { name: 'CS2040 AY22-23 Sem 2.pdf', bytes: await paperWith(4) },
  ]);
  const batch = page.getByRole('complementary', { name: 'Batch' });
  await expect(batch.getByRole('status')).toHaveText(/2 ready\s*1 to check\s*1 can’t open/);

  await batch.getByRole('button', { name: /CS2040 AY22.23 Sem 2/ }).click();
  let mode = await duplicateRuleSet(page, /^Rule set Question N$/);
  const source = mode.getByRole('group', { name: 'Preview on' });
  await expect(source.getByRole('button', { name: 'Your paper' })).toHaveAttribute('aria-pressed', 'true');
  await expect(mode.getByRole('img', { name: 'CS2040 AY22-23 Sem 2.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout(page)).toHaveText('Finds 4 questions');
  await expectNoAxeViolations(page);

  // The picker lists only papers Margin can read.
  const picker = mode.getByRole('combobox', { name: 'Paper to preview' });
  await expect(picker.getByRole('option')).toHaveText(['CS2040 AY23-24 Sem 1.pdf', 'Tutorial 4.pdf', 'CS2040 AY22-23 Sem 2.pdf']);
  await picker.selectOption({ label: 'Tutorial 4.pdf' });
  await expect(readout(page)).toHaveText('Finds no questions');
  await picker.selectOption({ label: 'CS2040 AY23-24 Sem 1.pdf' });
  await expect(readout(page)).toHaveText('Finds 2 questions');

  await mode.getByRole('button', { name: 'Cancel' }).click();
  await expect(mode).toHaveCount(0);

  // A paper that can't be previewed starts the preview on the first readable one.
  await batch.getByRole('button', { name: /Locked final/ }).click();
  mode = await duplicateRuleSet(page, /^Rule set Question N$/);
  await expect(mode.getByRole('img', { name: 'CS2040 AY23-24 Sem 1.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout(page)).toHaveText('Finds 2 questions');
});
