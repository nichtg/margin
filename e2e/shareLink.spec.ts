import { expect, test, type Page } from '@playwright/test';
import { encodeShareLink } from '../src/ruleSets/codec';
import { starterRuleSets } from '../src/ruleSets/starters';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { expectNoAxeViolations } from './support';

// A one-page paper with the given number of "Question N" labels.
const paperWith = (questions: number) =>
  makeSourcePdf({
    pages: [{ lines: Array.from({ length: questions }, (_, i) => ({ text: `Question ${i + 1} Find x.`, x: 72, y: 100 + i * 150 })) }],
  });
const notes = () => makeSourcePdf({ pages: [{ lines: [{ text: 'Tutorial 4: Graphs', x: 72, y: 100 }] }] });

const pdf = (name: string, bytes: Uint8Array) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from(bytes) });

const readout = (page: Page) => page.getByRole('status').filter({ hasText: /^Finds/ });

async function fromChip(page: Page, chip: string, item: 'New' | 'Duplicate' | 'Delete') {
  await page.getByRole('button', { name: chip }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
}

test('journey 3: a Share Link to the landing page opens the tool, imports its rule set, and the student works on a copy', async ({ page, baseURL }) => {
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

  // Rule set mode previews the rules on the sample paper and updates as they change.
  await page.getByRole('button', { name: 'Rule set: CS2040 Tutorials' }).click();
  await expect(page.getByRole('menu', { name: 'Rule sets' })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  const mode = page.getByRole('main', { name: 'Edit “CS2040 Tutorials (copy)”' });
  await expect(mode).toBeVisible();
  await expect(mode.getByRole('img', { name: 'Sample paper, page 1 of 2' })).toBeVisible();
  await expect(mode.getByRole('img', { name: 'Sample paper, page 2 of 2' })).toBeVisible();
  await expect(readout(page)).toHaveText('Finds 5 questions · 7 sub-parts');
  await expectNoAxeViolations(page);

  await mode.getByRole('button', { name: /^Sub-parts/ }).click();
  await mode.getByRole('button', { name: '(a)', exact: true }).click();
  await expect(readout(page)).toHaveText('Finds 5 questions');
  await mode.getByRole('textbox', { name: 'Label words' }).fill('Q');
  await expect(readout(page)).toHaveText('Finds no questions');
  await mode.getByRole('textbox', { name: 'Label words' }).fill('Question');
  await expect(readout(page)).toHaveText('Finds 5 questions');
  await expectNoAxeViolations(page);

  // Before any drop, Your paper previews a chosen PDF without adding it to the batch.
  const source = mode.getByRole('group', { name: 'Preview on' });
  await expect(source.getByRole('button', { name: 'Sample paper' })).toHaveAttribute('aria-pressed', 'true');
  await source.getByRole('button', { name: 'Your paper' }).click();
  await expect(mode.getByRole('heading', { name: 'Preview on one of your PDFs' })).toBeVisible();
  await expect(readout(page)).toHaveCount(0);
  await expectNoAxeViolations(page);

  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), mode.getByRole('button', { name: 'Choose a PDF…' }).click()]);
  await chooser.setFiles([pdf('MA1521 Tutorial 3.pdf', await paperWith(3))]);
  await expect(mode.getByRole('img', { name: 'MA1521 Tutorial 3.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout(page)).toHaveText('Finds 3 questions');
  await expect(mode.getByText('Only for this preview. It isn’t added to your batch.')).toBeVisible();
  await expectNoAxeViolations(page);

  const [another] = await Promise.all([page.waitForEvent('filechooser'), mode.getByRole('button', { name: 'Choose another…' }).click()]);
  await another.setFiles([pdf('Tutorial 4.pdf', await notes())]);
  await expect(mode.getByRole('img', { name: 'Tutorial 4.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout(page)).toHaveText('Finds no questions');
  await source.getByRole('button', { name: 'Sample paper' }).click();
  await expect(readout(page)).toHaveText('Finds 5 questions');
  await source.getByRole('button', { name: 'Your paper' }).click();
  await expect(readout(page)).toHaveText('Finds no questions');

  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(mode).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Rule set: CS2040 Tutorials (copy)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Batch' })).toHaveCount(0);

  // Delete asks first, with Cancel focused, then goes back to the first starter.
  await fromChip(page, 'Rule set: CS2040 Tutorials (copy)', 'Delete');
  const confirm = page.getByRole('alertdialog', { name: 'Delete “CS2040 Tutorials (copy)”?' });
  await expect(confirm).toBeVisible();
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await expectNoAxeViolations(page);
  await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(confirm).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Rule set: Question N' })).toBeVisible();

  // The imported rule set is picked from the menu.
  await page.getByRole('button', { name: 'Rule set: Question N' }).click();
  await page.getByRole('menuitemradio', { name: 'CS2040 Tutorials' }).click();
  await expect(page.getByRole('button', { name: 'Rule set: CS2040 Tutorials' })).toBeVisible();

  // Ignore zones are drawn on the preview, and Cancel leaves a new rule set unsaved.
  await fromChip(page, 'Rule set: CS2040 Tutorials', 'New');
  const fresh = page.getByRole('main', { name: 'Edit “New rule set”' });
  await expect(readout(page)).toHaveText('Finds 5 questions · 7 sub-parts');
  await fresh.getByRole('button', { name: /^Ignore zones/ }).click();
  const zones = fresh.getByRole('group', { name: 'Ignore zones' });
  await zones.getByRole('radio', { name: 'Manual' }).click();

  const topBand = zones.getByRole('spinbutton', { name: 'Top band' });
  const before = Number(await topBand.inputValue());
  const edge = fresh.getByRole('slider', { name: 'Top ignore zone edge, page 1' });
  await edge.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(topBand).toHaveValue(String(before + 1));
  await expect(edge).toHaveAttribute('aria-valuenow', String(before + 1));

  // Dragging the edge moves the band to the pointer.
  const box = (await fresh.getByRole('img', { name: 'Sample paper, page 1 of 2' }).boundingBox())!;
  const grip = (await edge.boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2, box.y + box.height * 0.2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Number(await topBand.inputValue())).toBeGreaterThan(18);
  await expect.poll(async () => Number(await topBand.inputValue())).toBeLessThan(22);
  await expectNoAxeViolations(page);

  await fresh.getByRole('button', { name: 'Cancel' }).click();
  await expect(fresh).toHaveCount(0);
  await page.getByRole('button', { name: 'Rule set: CS2040 Tutorials' }).click();
  await expect(page.getByRole('menuitemradio', { name: /New rule set/ })).toHaveCount(0);
});
