import { expect, test, type Locator, type Page, type ViewportSize } from '@playwright/test';
import { expectNoAxeViolations } from './support';

async function openTheEditor(page: Page): Promise<Locator> {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Edit rule set' }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(mode).toBeVisible();
  await mode.getByRole('button', { name: /^Question labels/ }).click();
  return mode;
}

const EXAMPLE_NAMES = ['label words', 'labels look like', 'sub-part styles', 'a sub-part on the label’s line', 'multiple-choice questions'];
const EXAMPLE_DRAWN_WIDTH_PX = 400;
const EXAMPLE_DRAWN_TEXT_PX = 13;

interface ExampleScreen {
  viewport: ViewportSize;
  smallestTextPx: number;
  mayScroll?: boolean;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function expectOnScreen(box: Box, viewport: ViewportSize, name: string) {
  expect(box.x, `${name}: left edge`).toBeGreaterThanOrEqual(0);
  expect(box.y, `${name}: top edge`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${name}: right edge`).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height, `${name}: bottom edge`).toBeLessThanOrEqual(viewport.height);
}

async function expectExampleReadableAndClear(page: Page, mode: Locator, name: string, { viewport, smallestTextPx, mayScroll = false }: ExampleScreen) {
  const trigger = mode.getByRole('button', { name: `Example: ${name}` });
  const example = page.getByRole('dialog', { name: `Example: ${name}` });
  const picture = example.getByRole('img');
  await expect(picture).toHaveJSProperty('complete', true);
  const scale = await picture.evaluate((img, drawnWidth) => img.clientWidth / drawnWidth, EXAMPLE_DRAWN_WIDTH_PX);
  expect(scale * EXAMPLE_DRAWN_TEXT_PX, `${name}: text size`).toBeGreaterThanOrEqual(smallestTextPx);
  await expect(picture).toHaveJSProperty('naturalWidth', EXAMPLE_DRAWN_WIDTH_PX * 2);

  await expect(async () => {
    const box = (await example.boundingBox())!;
    const mark = (await trigger.boundingBox())!;
    expectOnScreen(box, viewport, name);
    const apart =
      box.x >= mark.x + mark.width || box.x + box.width <= mark.x || box.y >= mark.y + mark.height || box.y + box.height <= mark.y;
    expect(apart, `${name}: clear of its “?”`).toBe(true);
    const clippedPx = await example.evaluate((popup) => popup.scrollHeight - popup.clientHeight);
    if (!mayScroll) expect(clippedPx, `${name}: shown in full`).toBe(0);
  }).toPass({ timeout: 5000 });
}

async function openSubParts(mode: Locator) {
  await mode.getByRole('button', { name: /^Sub-parts/ }).click();
}

const scrollToEdge = (trigger: Locator, edge: ScrollLogicalPosition) =>
  trigger.evaluate((button, block) => button.scrollIntoView({ block }), edge);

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
    expectOnScreen(box, page.viewportSize()!, 'label words');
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

test('every “?” example is readable, fully on screen and clear of its “?” at 1440×900, near the top and the bottom of the screen', async ({ page }) => {
  const viewport = { width: 1440, height: 900 };
  await page.setViewportSize(viewport);
  const mode = await openTheEditor(page);
  await openSubParts(mode);
  for (const edge of ['start', 'end'] as const) {
    for (const name of EXAMPLE_NAMES) {
      const trigger = mode.getByRole('button', { name: `Example: ${name}` });
      await scrollToEdge(trigger, edge);
      await trigger.click();
      await expectExampleReadableAndClear(page, mode, name, { viewport, smallestTextPx: 14 });
      await page.keyboard.press('Escape');
    }
  }
});

test.describe('on a phone', () => {
  const portrait = { width: 390, height: 844 };
  test.use({ hasTouch: true, isMobile: true, viewport: portrait });

  async function tapEveryExample(page: Page, mode: Locator, screen: ExampleScreen) {
    for (const edge of ['start', 'center', 'end'] as const) {
      for (const name of EXAMPLE_NAMES) {
        const trigger = mode.getByRole('button', { name: `Example: ${name}` });
        await scrollToEdge(trigger, edge);
        await trigger.tap();
        await expectExampleReadableAndClear(page, mode, name, screen);
        await trigger.tap();
        await expect(page.getByRole('dialog', { name: `Example: ${name}` })).toHaveCount(0);
      }
    }
  }

  test('every “?” example is readable, fully on screen and clear of its “?”, and a second tap on the “?” closes it', async ({ page }) => {
    const mode = await openTheEditor(page);
    await openSubParts(mode);
    await tapEveryExample(page, mode, { viewport: portrait, smallestTextPx: 11 });
  });

  test('on its side, where an example is taller than the room above or below its “?”, it still stays on screen and clear of it', async ({ page }) => {
    const landscape = { width: 844, height: 390 };
    await page.setViewportSize(landscape);
    const mode = await openTheEditor(page);
    await openSubParts(mode);
    await tapEveryExample(page, mode, { viewport: landscape, smallestTextPx: 11, mayScroll: true });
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
