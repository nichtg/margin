import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { dropFiles, expectButtonLabelsInOneRun, expectNoAxeViolations } from './support';

const A4_HEIGHT = 841.89;

const runOn = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative.', x: 72, y: 130 },
          { text: 'Then find its roots.', x: 72, y: 220 },
          { text: 'Question 2', x: 72, y: 320 },
          { text: 'Sketch the graph.', x: 72, y: 350 },
          { text: 'Formula sheet', x: 72, y: 700 },
        ],
      },
    ],
  });

const misnumbered = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative.', x: 72, y: 130 },
          { text: 'Question 7', x: 72, y: 320 },
          { text: 'Sketch the graph.', x: 72, y: 350 },
          { text: 'Question 2', x: 72, y: 520 },
          { text: 'Answer each part.', x: 72, y: 550 },
          { text: '(a)', x: 90, y: 580 },
          { text: 'Define a stack.', x: 120, y: 580 },
          { text: '(b)', x: 90, y: 610 },
          { text: 'Define a queue.', x: 120, y: 610 },
          { text: '(c)', x: 90, y: 640 },
          { text: 'Compare them.', x: 120, y: 640 },
        ],
      },
    ],
  });

const papers = async () => [
  { name: 'tutorial.pdf', bytes: await runOn() },
  { name: 'misnumbered.pdf', bytes: await misnumbered() },
];

async function watchForChanges(page: Page, selectors: string[]): Promise<() => Promise<string[]>> {
  await page.evaluate((watched) => {
    const changes: string[] = [];
    (window as unknown as { changes: string[] }).changes = changes;
    for (const selector of watched) {
      const target = document.querySelector(selector)!;
      new MutationObserver(() => changes.push(`${selector}: ${target.outerHTML}`)).observe(target, { attributes: true, childList: true, subtree: true, characterData: true });
    }
  }, selectors);
  return () => page.evaluate(() => (window as unknown as { changes: string[] }).changes);
}

async function worksheetLines(page: Page): Promise<{ text: string; page: number; y: number }[]> {
  const button = page.getByRole('button', { name: 'This worksheet', exact: true });
  await expect(button).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const pages = await readVisibleText(new Uint8Array(readFileSync(await download.path())));
  return pages.flatMap((p) => p.items.map((i) => ({ text: i.text, page: p.pageNumber, y: i.y })));
}

test('journey 4: move a boundary, promote, merge and split sub-parts, and mark one not a question, then check the rebuilt worksheets', async ({ page }) => {
  const asked: string[] = [];
  page.on('dialog', (dialog) => {
    asked.push(dialog.type());
    void dialog.dismiss();
  });

  await page.goto('/app');
  await dropFiles(page, await papers());
  await page.getByRole('button', { name: 'Open tutorial.pdf' }).click();
  const batch = page.getByRole('complementary', { name: 'Batch' });
  await page.getByRole('button', { name: 'Source PDF' }).click();
  expect((await worksheetLines(page)).map((l) => l.text)).toContain('Formula sheet');

  const editor = page.getByRole('region', { name: 'Question editor' });
  const status = editor.getByRole('status').locator('span').first();
  await expect(status).toHaveText('Page 1 of 1 · 2 questions · 100%');

  const tools = page.getByRole('toolbar', { name: 'Question editor tools' });
  await tools.getByRole('button', { name: 'Zoom in' }).hover();
  await expect(page.locator('[data-tooltip-content]')).toHaveText('Zoom in +');
  await tools.getByRole('button', { name: 'Source PDF' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tools.getByRole('button', { name: 'Mark questions' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tools.getByRole('button', { name: 'Zoom out' })).toBeFocused();
  await expect(tools.locator('button[tabindex="0"]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  const panel = page.getByRole('complementary', { name: 'Selected question' });
  await expect(panel.getByRole('heading', { name: 'Question 2' })).toBeVisible();
  await expect(panel).toContainText('Page 1');
  await expect(panel).toContainText('Move changes where it starts or ends. Split gives each sub-part its own working space; Merge makes them share one.');
  await expect(status).toHaveText('Question 2 · page 1 · 2 questions · 100%');
  const actions = panel.getByRole('toolbar', { name: 'Question tools' });
  await expect(actions.getByRole('button')).toHaveText(['Move M', 'Split S', 'Merge']);
  await expect(panel.getByRole('button', { name: 'Undo' })).toHaveAttribute('aria-keyshortcuts', 'Control+Z Meta+Z');
  await expect(panel.getByRole('button', { name: 'More question actions' })).toHaveAttribute('aria-haspopup', 'menu');
  await expect(actions.getByRole('button', { name: 'Move', exact: true })).toHaveAttribute('aria-keyshortcuts', 'M');
  await expect(actions.getByRole('button', { name: 'Split', exact: true })).toHaveAttribute('aria-keyshortcuts', 'S');
  await expect(actions.getByRole('button', { name: 'Split', exact: true })).toBeDisabled();
  await expect(page.getByRole('banner').getByRole('button', { name: /Rule set/ })).toHaveCount(0);

  await page.keyboard.press('m');
  await expect(actions.getByRole('button', { name: 'Move', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const end = page.getByRole('slider', { name: 'End of Question 2', exact: true });
  await expect(end).toBeVisible();
  await expect(end).toHaveText('Question 2 ends');
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await end.scrollIntoViewIfNeeded();
  const sheet = await page.locator('[data-page="1"]').boundingBox();
  const handle = await end.boundingBox();
  await page.mouse.move(handle!.x + 40, handle!.y + handle!.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle!.x + 40, sheet!.y + sheet!.height * (500 / A4_HEIGHT), { steps: 8 });
  await page.mouse.up();
  await expect(end).toHaveAttribute('aria-valuetext', 'Page 1, 42% down');
  await expect(editor.getByText('Left out of the worksheet')).toBeVisible();
  expect((await worksheetLines(page)).map((l) => l.text)).toEqual([
    'Question 1',
    'Find the derivative.',
    'Then find its roots.',
    'Question 2',
    'Sketch the graph.',
  ]);
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  const start = page.getByRole('slider', { name: 'Start of Question 2, end of Question 1', exact: true });
  await expect(start).toHaveText('Question 1 ends·Question 2 starts');
  await start.focus();
  await page.keyboard.press('Shift+ArrowUp');
  await expect(start).toHaveAttribute('aria-valuetext', 'Page 1, 27% down');
  await expect(page.getByRole('button', { name: 'This worksheet', exact: true })).toBeEnabled();

  await page.getByRole('button', { name: 'Question 1', exact: true }).click();
  await page.keyboard.press('s');
  await expect(status).toHaveText('Question 1 · page 1 · 2 questions · 100%');

  await page.keyboard.press('+');
  await expect(status).toContainText('110%');
  await page.keyboard.press('-');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('complementary', { name: 'Paper' })).toBeVisible();

  await batch.getByRole('button', { name: /misnumbered\.pdf/ }).click();
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await expect(status).toHaveText('Page 1 of 1 · 2 questions · 100%');
  const markers = page.getByRole('button', { name: /^Make this a question/ });
  await expect(markers).toHaveCount(1);
  const marker = page.getByRole('button', { name: 'Make this a question: Question 7', exact: true });
  await expect(marker).toHaveText('+ Make this a question');
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);

  await marker.focus();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('Question 7 · page 1 · 3 questions · 100%');
  await expect(page.getByRole('button', { name: 'Question 7', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(markers).toHaveCount(0);
  let promoted = await worksheetLines(page);
  const at = (text: string) => promoted.find((l) => l.text === text)!;
  expect(at('Question 7').page > at('Find the derivative.').page || at('Question 7').y - at('Find the derivative.').y > 150).toBe(true);

  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  const split = actions.getByRole('button', { name: 'Split', exact: true });
  const merge = actions.getByRole('button', { name: 'Merge', exact: true });
  await expect(split).toBeDisabled();
  await merge.click();
  await expect(panel.getByRole('switch', { name: 'Split at (b)' })).not.toBeChecked();
  await expect(panel.getByRole('switch', { name: 'Split at (c)' })).not.toBeChecked();
  await expect(merge).toBeDisabled();
  await expect(status).toHaveText('Question 2 · page 1 · 3 questions · 100%');
  await page.keyboard.press('s');
  await expect(panel.getByRole('switch', { name: 'Split at (b)' })).toBeChecked();
  await expect(panel.getByRole('switch', { name: 'Split at (c)' })).toBeChecked();
  await expect(split).toBeDisabled();
  const changes = await watchForChanges(page, ['header .dl', '[aria-label="Selected question"] p.status']);
  await panel.getByRole('switch', { name: 'Split at (b)' }).click();
  await expect(panel.getByRole('switch', { name: 'Split at (b)' })).not.toBeChecked();
  await expect(panel.getByRole('switch', { name: 'Split at (b)' })).toBeEnabled();
  expect(await changes()).toEqual([]);
  await expect(panel.getByRole('switch', { name: 'Split at (c)' })).toBeChecked();
  await expect(status).toHaveText('Question 2 · page 1 · 3 questions · 100%');
  await expectNoAxeViolations(page);
  await expectButtonLabelsInOneRun(page);
  promoted = await worksheetLines(page);
  expect([at('Define a queue.').page, at('Define a queue.').y - at('Define a stack.').y]).toEqual([at('Define a stack.').page, 30]);
  expect(at('Compare them.').page !== at('Define a queue.').page || at('Compare them.').y - at('Define a queue.').y > 30).toBe(true);

  await page.getByRole('button', { name: 'Question 7', exact: true }).click();
  const more = panel.getByRole('button', { name: 'More question actions' });
  await more.focus();
  await page.keyboard.press('Enter');
  const notAQuestion = page.getByRole('menu').getByRole('menuitem', { name: /^Not a question/ });
  await expect(notAQuestion).toBeFocused();
  await expect(notAQuestion).toContainText('Its content joins the question before it.');
  await expectNoAxeViolations(page);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(panel).toContainText('Not a question: its content joins the question before it.');
  await expect(status).toHaveText('Question 7 · page 1 · 2 questions · 100%');
  await expect(page.getByRole('button', { name: 'This worksheet', exact: true })).toBeEnabled();
  const strip = page.getByRole('button', { name: 'Question 7, not a question', exact: true });
  await expect(strip).toBeVisible();
  expect(await strip.evaluate((el) => getComputedStyle(el.querySelector('.mark-tag')!).textDecorationLine)).toBe('line-through');
  await expectNoAxeViolations(page);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await strip.click();
  await panel.getByRole('button', { name: 'Make it a question again' }).click();
  await expect(status).toHaveText('Question 7 · page 1 · 3 questions · 100%');
  await expect(page.getByRole('button', { name: 'Question 7', exact: true })).toBeVisible();

  await page.close({ runBeforeUnload: true });
  await expect.poll(() => asked).toEqual(['beforeunload']);
});

const threeQuestions = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative.', x: 72, y: 130 },
          { text: 'Question 2', x: 72, y: 300 },
          { text: 'Sketch the graph.', x: 72, y: 330 },
          { text: 'Question 3', x: 72, y: 500 },
          { text: 'State the rule.', x: 72, y: 530 },
          { text: 'Prove it.', x: 72, y: 650 },
        ],
      },
    ],
  });

test('dragging an end past the next question joins it, says so beside the line, and Undo brings it back', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'three.pdf', bytes: await threeQuestions() }]);
  await page.getByRole('button', { name: 'Open three.pdf' }).click();
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await page.getByRole('button', { name: 'Question 1', exact: true }).click();
  await page.keyboard.press('m');

  const end = page.getByRole('slider', { name: 'End of Question 1, start of Question 2', exact: true });
  await end.scrollIntoViewIfNeeded();
  const sheet = (await page.locator('[data-page="1"]').boundingBox())!;
  const handle = (await end.boundingBox())!;
  const dropY = sheet.y + sheet.height * (600 / A4_HEIGHT);
  await page.mouse.move(handle.x + 40, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + 40, dropY, { steps: 8 });
  await expect(end).toHaveText('Question 1 ends·Removes Question 2');
  await page.mouse.up();

  const strip = page.getByRole('button', { name: 'Question 2, not a question', exact: true });
  await expect(strip).toBeVisible();
  const joinedEnd = page.getByRole('slider', { name: 'End of Question 1, start of Question 3', exact: true });
  await expect(joinedEnd).toHaveText('Question 1 ends·Question 3 starts');
  const notice = page.locator('.join-notice');
  await expect(notice).toHaveText('Removed Question 2 as a question.');
  await expect(page.getByRole('status').filter({ hasText: 'Removed Question 2 as a question.' })).toHaveCount(1);
  const placed = (await notice.boundingBox())!;
  const line = (await joinedEnd.boundingBox())!;
  expect(placed.y - (line.y + line.height / 2)).toBeGreaterThan(0);
  expect(placed.y - (line.y + line.height)).toBeLessThan(16);
  expect(Math.abs(placed.y - dropY)).toBeLessThan(100);
  expect(placed.x).toBeGreaterThan(sheet.x + sheet.width / 2);
  await expectNoAxeViolations(page);

  await page.keyboard.press('Control+z');
  await expect(strip).toHaveCount(0);
  await expect(notice).toHaveCount(0);
  await expect(end).toBeVisible();

  const from = (await end.boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, dropY, { steps: 8 });
  await page.mouse.up();
  await expect(notice).toBeVisible();
  await expect(notice).toHaveCount(0, { timeout: 8000 });
  await strip.click();
  await page.getByRole('complementary', { name: 'Selected question' }).getByRole('button', { name: 'Make it a question again' }).click();
  await expect(page.getByRole('button', { name: 'Question 2', exact: true })).toBeVisible();
});

test('arrow keys add up across the blank space below a question, and take the last one to the content further down', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'tutorial.pdf', bytes: await runOn() }]);
  await page.getByRole('button', { name: 'Open tutorial.pdf' }).click();
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await page.getByRole('button', { name: 'Question 1', exact: true }).click();
  await page.keyboard.press('m');
  const undo = page.getByRole('complementary', { name: 'Selected question' }).getByRole('button', { name: 'Undo' });
  const rebuilt = () => expect(page.getByRole('button', { name: 'This worksheet', exact: true })).toBeEnabled();
  const pointsDown = (line: Locator) => line.evaluate((el, pageHeight) => (parseFloat(el.style.top) / 100) * pageHeight, A4_HEIGHT);

  const end = page.getByRole('slider', { name: 'End of Question 1, start of Question 2', exact: true });
  await end.focus();
  const from = await pointsDown(end);
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  await expect.poll(() => pointsDown(end)).toBeCloseTo(from + 32, 1);
  await rebuilt();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('ArrowDown');
    await rebuilt();
  }
  await expect.poll(() => pointsDown(end)).toBeCloseTo(from + 56, 1);
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => pointsDown(end)).toBeCloseTo(from + 48, 1);
  await expect(end).toBeFocused();

  await page.keyboard.press('Control+z');
  await expect.poll(() => pointsDown(end)).toBeCloseTo(from + 56, 1);

  for (let i = 0; i < 7; i++) await undo.click();
  await expect(undo).toBeDisabled();

  await page.getByRole('button', { name: 'Question 2', exact: true }).click();
  const lastEnd = page.getByRole('slider', { name: 'End of Question 2', exact: true });
  await lastEnd.focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press('Shift+ArrowUp');
  const leftOut = page.getByText('Left out of the worksheet');
  await expect(leftOut).toBeVisible();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowDown');
  await expect(leftOut).toHaveCount(0);
  await expect(lastEnd).toBeFocused();
});

const longQuestion = () =>
  makeSourcePdf({
    pages: [
      { lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'Find the derivative.', x: 72, y: 130 }, { text: 'Question 2', x: 72, y: 300 }, { text: 'Read the case.', x: 72, y: 330 }] },
      { lines: [{ text: 'The case goes on.', x: 72, y: 100 }] },
      { lines: [{ text: 'State the rule.', x: 72, y: 300 }, { text: 'Prove it.', x: 72, y: 400 }] },
    ],
  });

test('an edge moved to another page with the arrow keys keeps the focus, so the next press still moves it', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'case.pdf', bytes: await longQuestion() }]);
  await page.getByRole('button', { name: 'Open case.pdf' }).click();
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await page.getByRole('button', { name: 'Question 2', exact: true }).first().click();
  await page.keyboard.press('m');

  const end = page.getByRole('slider', { name: 'End of Question 2', exact: true });
  await end.focus();
  await expect(end).toHaveAttribute('aria-valuetext', /^Page 3,/);
  for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+ArrowUp');
  await expect(end).toHaveAttribute('aria-valuetext', 'Page 2, 91% down');
  await expect(end).toBeFocused();
  await page.keyboard.press('Shift+ArrowUp');
  await expect(end).toHaveAttribute('aria-valuetext', 'Page 2, 82% down');
});

test('stepping an end scrolls it into view once, and dragging the start afterwards leaves the page where it is', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'case.pdf', bytes: await longQuestion() }]);
  await page.getByRole('button', { name: 'Open case.pdf' }).click();
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await page.getByRole('button', { name: 'Question 2', exact: true }).first().click();
  await page.keyboard.press('m');

  const end = page.getByRole('slider', { name: 'End of Question 2', exact: true });
  const start = page.getByRole('slider', { name: 'Start of Question 2, end of Question 1', exact: true });
  await expect(end).not.toBeInViewport();
  await page.getByRole('group', { name: 'Question 2 ends' }).getByRole('button', { name: 'Earlier' }).click();
  await expect(end).toBeInViewport();

  const pages = page.getByRole('region', { name: 'Pages' });
  const scrolledTo = () => pages.evaluate((scroller) => scroller.scrollTop);
  const rebuilt = () => expect(page.getByRole('button', { name: 'This worksheet', exact: true })).toBeEnabled();
  await start.evaluate((line) => line.scrollIntoView({ block: 'center' }));
  const before = await scrolledTo();
  await rebuilt();
  expect(await scrolledTo()).toBe(before);

  const handle = (await start.boundingBox())!;
  const middle = { x: handle.x + 40, y: handle.y + handle.height / 2 };
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.down();
  await page.mouse.move(middle.x, middle.y - 60, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await start.boundingBox())!.y).toBeLessThan(handle.y - 50);
  await rebuilt();
  expect(await scrolledTo()).toBe(before);
});

test.describe('on a touch tablet', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });

  test('hides the keyboard shortcut labels but keeps the shortcuts named', async ({ page }) => {
    await page.goto('/app');
    await dropFiles(page, await papers());
    await page.getByRole('button', { name: /^(Open|Check) misnumbered\.pdf$/ }).click();
    await page.getByRole('button', { name: 'Source PDF' }).click();
    await page.getByRole('button', { name: 'Question 2', exact: true }).click();

    const actions = page.getByRole('toolbar', { name: 'Question tools' });
    await expect(actions.getByRole('button', { name: 'Move', exact: true })).toHaveAttribute('aria-keyshortcuts', 'M');
    await expect(actions.getByRole('button', { name: 'Split', exact: true })).toHaveAttribute('aria-keyshortcuts', 'S');
    expect(await page.locator('kbd').count()).toBeGreaterThan(0);
    for (const label of await page.locator('kbd').all()) await expect(label).toBeHidden();
  });
});

test('choosing another rule set in the Question Editor says the batch runs again', async ({ page }) => {
  await page.goto('/app');
  await dropFiles(page, await papers());
  await page.getByRole('button', { name: 'Open tutorial.pdf' }).click();
  await expect(page.getByRole('region', { name: 'Question editor' })).toBeVisible();

  await page.getByRole('complementary', { name: 'Paper' }).getByRole('button', { name: /Rule set/ }).click();
  await page.getByRole('menuitemradio', { name: 'QN', exact: true }).click();
  const message = page.getByRole('status').filter({ hasText: 'Running 2 papers again with QN.' });
  await expect(message).toBeVisible();
  await message.getByRole('button', { name: 'Dismiss' }).click();
  await expect(message).toHaveCount(0);
});

test('a file name with no spaces too long for its row ends in an ellipsis inside the row, in the Batch list and the narrow picker', async ({ page }) => {
  const long = 'SC1001_T04_Repetition_Looping_and_Nested_Loops_Week_Four.pdf';
  await page.goto('/app');
  await dropFiles(page, [
    { name: long, bytes: await runOn() },
    { name: 'Tutorial 2.pdf', bytes: await runOn() },
  ]);
  await page.getByRole('button', { name: `Open ${long}` }).click();

  const expectCutInsideRow = async (row: ReturnType<Page['locator']>) => {
    const name = row.getByTitle(long);
    const [rowBox, nameBox] = [(await row.boundingBox())!, (await name.boundingBox())!];
    expect(nameBox.x + nameBox.width).toBeLessThanOrEqual(rowBox.x + rowBox.width);
    const endsInEllipsis = await name.evaluate((el) =>
      [...el.querySelectorAll<HTMLElement>('span')].some((part) => getComputedStyle(part).textOverflow === 'ellipsis' && part.scrollWidth > part.clientWidth),
    );
    expect(endsInEllipsis).toBe(true);
  };

  await expectCutInsideRow(page.getByRole('complementary', { name: 'Batch' }).getByRole('button', { name: new RegExp(long) }));

  await page.setViewportSize({ width: 390, height: 844 });
  await expectCutInsideRow(page.getByRole('button', { name: new RegExp(`^${long}`) }).first());
});
