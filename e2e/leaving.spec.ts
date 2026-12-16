import { expect, test, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectNoAxeViolations } from './support';

const paperNamed = async (name: string) => ({
  name,
  bytes: await makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative.', x: 72, y: 130 },
          { text: 'Question 2', x: 72, y: 320 },
          { text: 'Sketch the graph.', x: 72, y: 350 },
        ],
      },
    ],
  }),
});

function recordLeaveWarnings(page: Page): string[] {
  const asked: string[] = [];
  page.on('dialog', (dialog) => {
    asked.push(dialog.type());
    void dialog.accept();
  });
  return asked;
}

test('the browser’s Back in the Question Editor asks to start over, with and without edits', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [await paperNamed('tutorial.pdf'), await paperNamed('lecture.pdf')]);
  await page.getByRole('button', { name: 'Open tutorial.pdf' }).click();
  const editor = page.getByRole('region', { name: 'Question editor' });
  await expect(editor).toBeVisible();

  await page.goBack();
  const prompt = page.getByRole('alertdialog', { name: 'Start over?' });
  await expect(prompt).toBeVisible();
  await expect(prompt.locator('.dialog-body p')).toHaveText(['This clears 2 papers.', 'Download your worksheets first to keep them.']);
  await expect(prompt.getByRole('button', { name: 'Keep working' })).toBeFocused();
  await expect(page).toHaveURL(/\/app$/);
  await expectNoAxeViolations(page);

  await page.keyboard.press('Escape');
  await expect(prompt).toHaveCount(0);
  await expect(editor).toBeVisible();

  await page.getByRole('button', { name: 'Source PDF' }).click();
  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  await page.getByRole('complementary', { name: 'Selected question' }).getByRole('button', { name: 'More question actions' }).click();
  await page.getByRole('menuitem', { name: /^Not a question/ }).click();
  await page.goBack();
  await expect(prompt.locator('.dialog-body p')).toHaveText(['This clears 2 papers and your edits.', 'Download your worksheets first to keep them.']);
  await prompt.getByRole('button', { name: 'Keep working' }).click();
  await expect(prompt).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Question 2, not a question', exact: true })).toBeVisible();

  await page.goBack();
  await prompt.getByRole('button', { name: 'Clear and go back' }).click();
  await expect(prompt).toHaveCount(0);
  await expect(editor).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Choose PDFs' })).toBeFocused();
  await expect(page.getByRole('button', { name: /tutorial\.pdf/ })).toHaveCount(0);
  await expect(page).toHaveURL(/\/app$/);
});

test('removing every paper in the Question Editor leaves no history entry behind, so Back leaves the tool', async ({ page }) => {
  await page.goto('/');
  await page.goto('/app');
  await dropFiles(page, [{ name: 'Scanned quiz.pdf', bytes: await makeSourcePdf({ pages: [{ images: [{ x: 0, y: 0, width: 595, height: 842 }] }] }) }]);
  await page.getByRole('button', { name: 'Check Scanned quiz.pdf' }).click();
  await expect(page.getByRole('heading', { name: 'This paper is a scan' })).toBeVisible();

  await page.getByRole('button', { name: 'Remove from batch' }).click();
  await expect(page.getByRole('button', { name: 'Choose PDFs' })).toBeVisible();
  await page.goBack();
  await expect(page).not.toHaveURL(/\/app$/);
});

test('reloading warns before leaving whenever the Batch has a paper', async ({ page }) => {
  const asked = recordLeaveWarnings(page);
  await page.goto('/app');
  await page.getByRole('heading', { level: 1 }).click();
  await page.reload();
  expect(asked).toEqual([]);

  await page.getByRole('heading', { level: 1 }).click();
  await dropFiles(page, [await paperNamed('tutorial.pdf')]);
  await expect(page.getByRole('button', { name: 'Open tutorial.pdf' })).toBeVisible();
  await page.reload();
  expect(asked).toEqual(['beforeunload']);
});

test('the Rule Set Editor asks before Cancel or Escape throws away changes, and closes at once without them', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mode).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'Edit rule set' }).click();
  await expect(mode).toBeVisible();
  await mode.getByRole('button', { name: 'Cancel' }).click();
  await expect(mode).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const name = mode.getByRole('textbox', { name: 'Name', exact: true });
  await name.fill('Mine');
  await mode.getByRole('button', { name: 'Cancel' }).click();
  const discard = page.getByRole('alertdialog', { name: 'Discard your changes?' });
  await expect(discard).toContainText('Your changes to Mine haven’t been saved.');
  await expect(discard.getByRole('button', { name: 'Keep editing' })).toBeFocused();
  await expectNoAxeViolations(page);
  await discard.getByRole('button', { name: 'Keep editing' }).click();
  await expect(discard).toHaveCount(0);
  await expect(name).toHaveValue('Mine');

  await page.keyboard.press('Escape');
  await expect(discard).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(discard).toHaveCount(0);
  await expect(name).toHaveValue('Mine');

  await page.keyboard.press('Escape');
  await discard.getByRole('button', { name: 'Discard changes' }).click();
  await expect(mode).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Rule set: Question N (copy)' }).first()).toBeVisible();
});

test('reloading warns before leaving while a rule set draft has changes', async ({ page }) => {
  const asked = recordLeaveWarnings(page);
  await page.goto('/app');
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await mode.getByRole('heading', { level: 1 }).click();
  await page.reload();
  expect(asked).toEqual([]);

  await page.getByRole('button', { name: 'Edit rule set' }).click();
  await mode.getByRole('textbox', { name: 'Name', exact: true }).fill('Mine');
  await page.reload();
  expect(asked).toEqual(['beforeunload']);
});
