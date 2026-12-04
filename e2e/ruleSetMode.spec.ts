import { expect, test, type Page } from '@playwright/test';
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

async function openFromChip(page: Page, chip: RegExp, item: 'New' | 'Duplicate' | 'Edit') {
  await page.getByRole('button', { name: chip }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
}

const readout = (page: Page) => page.getByRole('status').filter({ hasText: /^Finds/ });

test('Rule Set mode previews the rules on the sample paper and updates as they change', async ({ page }) => {
  await page.goto('/app');
  await openFromChip(page, /^Rule set: Question N$/, 'Duplicate');

  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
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

  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(mode).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Rule set: Question N (copy)' })).toBeVisible();
});

test('ignore zones are drawn on the preview, and Cancel leaves a new rule set unsaved', async ({ page }) => {
  await page.goto('/app');
  await openFromChip(page, /^Rule set: Question N$/, 'New');

  const mode = page.getByRole('main', { name: 'Edit “New rule set”' });
  await expect(readout(page)).toHaveText('Finds 5 questions · 7 sub-parts');
  await mode.getByRole('button', { name: /^Ignore zones/ }).click();
  const zones = mode.getByRole('group', { name: 'Ignore zones' });
  await zones.getByRole('radio', { name: 'Manual' }).click();

  const topBand = zones.getByRole('spinbutton', { name: 'Top band' });
  const before = Number(await topBand.inputValue());
  const edge = mode.getByRole('slider', { name: 'Top ignore zone edge, page 1' });
  await edge.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(topBand).toHaveValue(String(before + 1));
  await expect(edge).toHaveAttribute('aria-valuenow', String(before + 1));

  // Dragging the edge moves the band to the pointer.
  const box = (await mode.getByRole('img', { name: 'Sample paper, page 1 of 2' }).boundingBox())!;
  const grip = (await edge.boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2, box.y + box.height * 0.2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Number(await topBand.inputValue())).toBeGreaterThan(18);
  await expect.poll(async () => Number(await topBand.inputValue())).toBeLessThan(22);
  await expectNoAxeViolations(page);

  await mode.getByRole('button', { name: 'Cancel' }).click();
  await expect(mode).toHaveCount(0);
  await page.getByRole('button', { name: 'Rule set: Question N' }).click();
  await expect(page.getByRole('menuitemradio', { name: /New rule set/ })).toHaveCount(0);
});

test('Done applies the rule set to the batch', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'tutorial.pdf', bytes: await paperWithQLabels() }]);
  await expect(page.getByRole('button', { name: 'Try another rule set' })).toBeVisible();

  await openFromChip(page, /^Rule set\s*Question N$/, 'New');
  const mode = page.getByRole('main', { name: 'Edit “New rule set”' });
  // The preview starts on the batch's paper, so the readout shows what the new label finds there.
  await expect(mode.getByRole('img', { name: 'tutorial.pdf, page 1 of 1' })).toBeVisible();
  await expect(readout(page)).toHaveText('Finds no questions');
  await mode.getByRole('textbox', { name: 'Label words' }).fill('Q');
  await expect(readout(page)).toHaveText('Finds 2 questions');
  await mode.getByRole('button', { name: 'Done' }).click();

  await expect(page.getByRole('img', { name: /^Page 1 of / })).toBeVisible();
  await expect(page.getByRole('button', { name: /Rule set\s*New rule set/ })).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

  test('Duplicate says editing needs a larger screen, and Back keeps no copy', async ({ page }) => {
    await page.goto('/app');
    await openFromChip(page, /^Rule set: Question N$/, 'Duplicate');
    const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
    await expect(mode.getByRole('heading', { name: 'Editing rule sets needs a larger screen' })).toBeVisible();
    const back = mode.getByRole('button', { name: 'Back' });
    expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expectNoAxeViolations(page);

    await back.click();
    await expect(mode).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Rule set: Question N' })).toBeVisible();
  });
});
