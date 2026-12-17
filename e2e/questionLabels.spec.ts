import { expect, test } from '@playwright/test';
import { expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

test('adds a custom symbol after the number, keeps it through Done, removes it, and sees plain advanced pattern errors', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/app');
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await mode.getByRole('button', { name: /^Question labels/ }).click();
  const looks = mode.getByRole('group', { name: 'Labels look like' });
  await expect(looks.getByRole('button')).toHaveText([
    'Question 3',
    'Question 3.',
    'Question 3:',
    'Question 3A',
    'Question 3)',
    'Question 3-',
    '+ Other',
  ]);

  await mode.getByRole('textbox', { name: 'Label words' }).fill('Q, Question');
  await expect(looks.getByRole('button').first()).toHaveText('Q 3');

  await looks.getByRole('button', { name: '+ Other' }).click();
  const symbol = looks.getByRole('textbox', { name: 'Symbol after the number' });
  await expect(symbol).toBeFocused();
  await symbol.fill('*');
  await symbol.press('Enter');
  const custom = looks.getByRole('button', { name: 'Remove Q 3*' });
  await expect(custom).toHaveAttribute('aria-pressed', 'true');
  await expect(looks.getByRole('button', { name: '+ Other' })).toBeFocused();
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(mode).toHaveCount(0);
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  await mode.getByRole('button', { name: /^Question labels/ }).click();
  await expect(custom).toBeVisible();
  await custom.click();
  await expect(custom).toHaveCount(0);

  const advanced = mode.locator('details.advanced');
  await expect(advanced).not.toHaveAttribute('open');
  await advanced.getByText('Advanced pattern').click();
  await mode.getByRole('textbox', { name: 'Regular expression' }).fill('Q(\\d+');
  await expect(mode.getByRole('alert').filter({ hasText: 'advanced pattern' })).toHaveText("The advanced pattern isn't valid: unclosed bracket.");
  await expect(mode.getByRole('textbox', { name: 'Label words' })).toBeDisabled();
  await expect(looks.getByRole('button', { name: 'Q 3.' })).toBeDisabled();
  await expect(mode.getByText('Off while an advanced pattern is filled in.')).toBeVisible();
  await expectNoAxeViolations(page);
});
