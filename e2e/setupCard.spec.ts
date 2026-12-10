import { expect, test, type Page } from '@playwright/test';
import { expectButtonLabelsInOneRun, expectNoAxeViolations, finishTransitions } from './support';

const ruleSetPicker = (page: Page) => page.getByRole('button', { name: /^Rule set: / });

test('set-up card on a computer: the rule set menu, the settings tiles, the drop area’s paper and Ctrl+U', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByText('Labels like "Question 3", "Question 3:" or "Question 7A".')).toBeVisible();
  await expect(page.locator('kbd').filter({ hasText: 'Ctrl U' })).toBeVisible();

  await ruleSetPicker(page).click();
  const menu = page.getByRole('menu', { name: 'Rule sets' });
  await expect(menu.getByRole('menuitem', { name: 'Duplicate', exact: true })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  const tiles = page.getByRole('button', { name: /^Working space/ });
  await tiles.click();
  await page.getByRole('radio', { name: 'Lined' }).click();
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(tiles).toHaveAccessibleName(/Style Lined/);
  const drop = page.locator('.drop');
  await expect(drop).toHaveAttribute('data-style', 'lined');
  expect(await drop.evaluate((el) => getComputedStyle(el, '::before').backgroundImage)).toContain('linear-gradient');
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  const chooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Control+U');
  expect((await chooser).isMultiple()).toBe(true);

  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode).toBeVisible();
  await mode.getByRole('button', { name: 'Cancel' }).click();
  await expect(ruleSetPicker(page)).toHaveAccessibleName('Rule set: Question N (copy)');
});

test.describe('set-up card on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('fits the screen, hides shortcut labels, and opens the rule set menu as a bottom sheet', async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: 'Make worksheets' })).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await expect(page.locator('kbd')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Choose PDFs' })).toHaveAttribute('aria-keyshortcuts', 'Control+U Meta+U');
    await expect(page.getByText('Add your PDFs')).toBeVisible();

    const card = page.locator('.card');
    expect(await card.evaluate((el) => [getComputedStyle(el).borderTopStyle, getComputedStyle(el).paddingTop])).toEqual(['none', '0px']);

    const tileTops = await page.locator('.tile').evaluateAll((tiles) => tiles.map((t) => Math.round(t.getBoundingClientRect().top)));
    expect(tileTops).toHaveLength(3);
    expect(new Set(tileTops).size).toBe(1);

    const small = await page.locator('button:visible, [role="radio"]:visible, [role="switch"]:visible').evaluateAll((els) =>
      els
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.height < 44 || box.width < 44)
        .map(({ el, box }) => `${el.textContent?.trim()} ${Math.round(box.width)}x${Math.round(box.height)}`),
    );
    expect(small).toEqual([]);
    await expectNoAxeViolations(page);
    await expectButtonLabelsInOneRun(page);

    await ruleSetPicker(page).click();
    const menu = page.getByRole('menu', { name: 'Rule sets' });
    await expect(menu).toBeVisible();
    await finishTransitions(page);
    const sheet = (await menu.boundingBox())!;
    expect(sheet.x).toBe(0);
    expect(sheet.width).toBe(390);
    expect(Math.round(sheet.y + sheet.height)).toBe(844);
    await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);
    for (const item of await menu.locator('[role="menuitem"], [role="menuitemradio"]').all()) {
      await item.scrollIntoViewIfNeeded();
      const box = (await item.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(844);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoAxeViolations(page);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  });
});
