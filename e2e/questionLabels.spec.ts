import { expect, test, type Locator, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

async function saveAndReopen(page: Page, mode: Locator) {
  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(mode).toHaveCount(0);
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  await mode.getByRole('button', { name: /^Question labels/ }).click();
}

test('adds a custom symbol after the number, keeps it through Done, removes it, and sees plain advanced pattern errors', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/app');
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await mode.getByRole('button', { name: /^Question labels/ }).click();
  const looks = mode.getByRole('group', { name: 'Labels look like' });
  await expect(looks.locator('label')).toHaveText([
    'Question 3',
    'Question 3.',
    'Question 3:',
    'Question 3A',
    'Question 3)',
    'Question 3-',
  ]);

  await mode.getByRole('textbox', { name: 'Label words' }).fill('Q, Question');
  await expect(looks.getByRole('checkbox').first()).toHaveAccessibleName('Q 3');

  await looks.getByRole('button', { name: 'Other', exact: true }).click();
  const symbol = looks.getByRole('textbox', { name: 'Symbol after the number' });
  await expect(symbol).toBeFocused();
  await symbol.fill('*');
  await symbol.press('Enter');
  const custom = looks.getByRole('checkbox', { name: 'Q 3*', exact: true });
  await expect(custom).toBeChecked();
  await expect(looks.getByRole('button', { name: 'Other', exact: true })).toBeFocused();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await saveAndReopen(page, mode);
  await expect(custom).toBeChecked();
  await looks.getByText('Q 3*', { exact: true }).click();
  await expect(custom).not.toBeChecked();
  await custom.press('Space');
  await expect(custom).toBeChecked();
  await custom.press('Space');
  await expect(custom).toBeFocused();
  await expect(custom).not.toBeChecked();

  await saveAndReopen(page, mode);
  await expect(looks.getByRole('checkbox', { name: 'Q 3.', exact: true })).toBeChecked();
  await expect(custom).toHaveCount(0);

  await looks.getByRole('button', { name: 'Other', exact: true }).click();
  await symbol.fill('#');
  await symbol.press('Escape');
  await expect(looks.getByRole('checkbox', { name: 'Q 3#' })).toHaveCount(0);
  await looks.getByRole('button', { name: 'Other', exact: true }).click();
  await symbol.fill('*');
  await looks.getByRole('button', { name: 'Add' }).click();
  await expect(custom).toBeChecked();
  await looks.getByRole('button', { name: 'Remove Q 3*' }).click();
  await expect(custom).toHaveCount(0);
  await expect(looks.getByRole('button', { name: 'Other', exact: true })).toBeFocused();

  const advanced = mode.locator('details.advanced');
  await expect(advanced).not.toHaveAttribute('open');
  await advanced.getByText('Advanced pattern').click();
  await mode.getByRole('textbox', { name: 'Regular expression' }).fill('Q(\\d+');
  await expect(mode.getByRole('alert').filter({ hasText: 'advanced pattern' })).toHaveText("The advanced pattern isn't valid: unclosed bracket.");
  await expect(mode.getByRole('textbox', { name: 'Label words' })).toBeDisabled();
  await expect(looks.getByRole('checkbox', { name: 'Q 3.', exact: true })).toBeDisabled();
  await expect(mode.getByText('Off while an advanced pattern is filled in.')).toBeVisible();
  await expectNoAxeViolations(page);
});

test('ticking label looks and sub-part styles changes what the preview finds, and the only ticked ending stays ticked', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/app');
  const lines = ['Question 1. Find both.', '(a) Find x.', '(b) Find y.', 'Question 2) Prove it.'];
  const paper = await makeSourcePdf({ pages: [{ lines: lines.map((text, i) => ({ text, x: 72, y: 100 + i * 120 })) }] });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose PDFs' }).click()]);
  await chooser.setFiles([{ name: 'mixed.pdf', mimeType: 'application/pdf', buffer: Buffer.from(paper) }]);
  await expect(page.getByRole('heading', { name: '1 paper 1 ready' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  const found = mode.getByRole('region', { name: 'Preview' }).getByRole('status').filter({ hasText: 'Finds' });
  await expect(found).toHaveText('Finds 1 question · 2 sub-parts');

  await mode.getByRole('button', { name: /^Question labels/ }).click();
  const looks = mode.getByRole('group', { name: 'Labels look like' });
  const look = (name: string) => looks.getByRole('checkbox', { name, exact: true });
  await looks.getByText('Question 3)', { exact: true }).click();
  await expect(found).toHaveText('Finds 2 questions · 2 sub-parts');

  await mode.getByRole('button', { name: /^Sub-parts/ }).click();
  const bracketed = mode.getByRole('group', { name: 'Sub-part styles' }).getByRole('checkbox', { name: '(a)', exact: true });
  await bracketed.press('Space');
  await expect(bracketed).not.toBeChecked();
  await expect(found).toHaveText('Finds 2 questions');

  const reason = mode.getByText('Keep at least one.', { exact: true });
  await look('Question 3').press('Space');
  await look('Question 3:').press('Space');
  await expect(reason).toHaveCount(0);
  await look('Question 3)').press('Space');
  await expect(look('Question 3.')).toBeDisabled();
  await expect(look('Question 3.')).toBeChecked();
  await expect(look('Question 3.')).toHaveAccessibleDescription('Keep at least one.');
  await expect(reason).toBeVisible();
  await expect(look('Question 3A')).toBeEnabled();
  await expectNoAxeViolations(page);

  await look('Question 3-').press('Space');
  await expect(look('Question 3.')).toBeEnabled();
  await expect(reason).toHaveCount(0);
});

test.describe('on a 390 × 844 phone with touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('every row is at least 44px tall and nothing overflows', async ({ page }) => {
    await page.goto('/app');
    await page.getByRole('button', { name: 'Edit rule set' }).click();
    const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
    await mode.getByRole('button', { name: /^Question labels/ }).click();
    await mode.getByRole('button', { name: /^Sub-parts/ }).click();
    await mode.getByRole('textbox', { name: 'Label words' }).fill('Examinationquestionwithaverylongunbrokenlabelword');
    const looks = mode.getByRole('group', { name: 'Labels look like' });
    await looks.getByRole('button', { name: 'Other', exact: true }).tap();
    await looks.getByRole('textbox', { name: 'Symbol after the number' }).fill('*');
    await looks.getByRole('button', { name: 'Add' }).tap();

    const styles = mode.getByRole('group', { name: 'Sub-part styles' });
    const targets = [...(await looks.locator('label, button').all()), ...(await styles.locator('label').all())];
    expect(targets).toHaveLength(13);
    for (const target of targets) {
      const box = (await target.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expectNoAxeViolations(page);
  });
});
