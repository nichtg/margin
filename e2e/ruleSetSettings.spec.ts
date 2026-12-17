import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './support';

async function openTheEditor(page: Page): Promise<Locator> {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode).toBeVisible();
  await mode.getByRole('button', { name: /^Question labels/ }).click();
  return mode;
}

test('a keyboard user skips the settings: one Tab past the header reaches “Skip to preview”, which shows and moves focus to the preview', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await openTheEditor(page);
  const skip = mode.getByRole('link', { name: 'Skip to preview' });
  await expect(skip).not.toBeInViewport();

  await mode.getByRole('button', { name: 'Done' }).focus();
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  const settings = (await mode.getByRole('complementary', { name: 'Rule set settings' }).boundingBox())!;
  const link = (await skip.boundingBox())!;
  expect(link.y).toBeGreaterThanOrEqual(settings.y);
  await expectNoAxeViolations(page);

  await page.keyboard.press('Enter');
  await expect(mode.getByRole('region', { name: 'Preview' })).toBeFocused();
});

test('hovering a “?” example shows it, moving away hides it, and a click keeps it open', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await openTheEditor(page);
  const trigger = mode.getByRole('button', { name: 'Example: labels look like' });
  const example = page.getByRole('dialog', { name: 'Example: labels look like' });

  await trigger.hover();
  await expect(example).toBeVisible();
  await mode.getByRole('heading', { level: 1 }).hover();
  await expect(example).toHaveCount(0);

  await trigger.click();
  await mode.getByRole('heading', { level: 1 }).hover();
  await expect(example).toBeVisible();
  await trigger.click();
  await expect(example).toHaveCount(0);
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });

  test('a tap opens a “?” example in full view, and Escape or a tap outside closes it', async ({ page }) => {
    const mode = await openTheEditor(page);
    const trigger = mode.getByRole('button', { name: 'Example: label words' });
    await trigger.tap();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const example = page.getByRole('dialog', { name: 'Example: label words' });
    await expect(example).toBeVisible();
    await expect(example.getByRole('img')).toBeVisible();

    const box = (await example.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1024);
    expect(box.y + box.height).toBeLessThanOrEqual(768);
    for (const [x, y] of [
      [box.x + box.width / 2, box.y + 4],
      [box.x + box.width / 2, box.y + box.height - 4],
      [box.x + 4, box.y + box.height / 2],
      [box.x + box.width - 4, box.y + box.height / 2],
    ]) {
      expect(await page.evaluate(([px, py]) => !!document.elementFromPoint(px, py)?.closest('[role="dialog"]'), [x, y])).toBe(true);
    }
    await expectNoAxeViolations(page);

    await page.keyboard.press('Escape');
    await expect(example).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(mode).toBeVisible();

    await trigger.tap();
    await expect(example).toBeVisible();
    await mode.getByRole('heading', { level: 1 }).tap();
    await expect(example).toHaveCount(0);
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

test('field errors wait until the student leaves the field; Done refuses an incomplete rule set and goes to the first field to fix', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await openTheEditor(page);
  const name = mode.getByRole('textbox', { name: 'Name', exact: true });
  const words = mode.getByRole('textbox', { name: 'Label words' });
  const nameError = mode.getByRole('alert').filter({ hasText: 'Give the rule set a name.' });
  const wordsError = mode.getByRole('alert').filter({ hasText: 'Add a label word, such as "Q" in "Q1".' });
  const labels = mode.getByRole('button', { name: /^Question labels/ });

  await name.fill('');
  await expect(nameError).toHaveCount(0);
  await words.fill('');
  await expect(nameError).toBeVisible();
  await expect(wordsError).toHaveCount(0);
  await expect(mode.getByText('Needs a fix')).toHaveCount(0);
  await labels.click();
  await expect(labels).toHaveAttribute('aria-expanded', 'false');

  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(name).toBeFocused();
  await expect(nameError).toBeVisible();
  await expect(labels).toHaveAttribute('aria-expanded', 'false');
  await expect(labels).toContainText('Needs a fix');
  await expectNoAxeViolations(page);

  await name.fill('Tutorials');
  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(labels).toHaveAttribute('aria-expanded', 'true');
  await expect(words).toBeFocused();
  await expect(wordsError).toBeVisible();
  await expect(mode).toBeVisible();

  await words.fill('Question');
  await mode.getByRole('button', { name: 'Done' }).click();
  await expect(mode).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Rule set: Tutorials' })).toBeVisible();
});

test('Done on an advanced pattern that can’t be read opens Question labels and the advanced pattern, and focuses it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await openTheEditor(page);
  const advanced = mode.locator('details.advanced');
  await advanced.locator('summary').click();
  await mode.getByRole('textbox', { name: 'Regular expression' }).fill('Q(\\d+');
  await advanced.locator('summary').click();
  const labels = mode.getByRole('button', { name: /^Question labels/ });
  await labels.click();
  await expect(labels).toHaveAttribute('aria-expanded', 'false');

  await mode.getByRole('button', { name: 'Done' }).click();

  await expect(labels).toHaveAttribute('aria-expanded', 'true');
  await expect(advanced).toHaveAttribute('open');
  await expect(mode.getByRole('textbox', { name: 'Regular expression' })).toBeFocused();
  await expect(mode.getByRole('alert').filter({ hasText: 'advanced pattern' })).toHaveText("The advanced pattern isn't valid: unclosed bracket.");
});
