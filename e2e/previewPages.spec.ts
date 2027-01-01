import { expect, test, type Locator, type Page } from '@playwright/test';
import { samplePaperBytes } from '../src/ui/ruleSets/samplePaper';
import { makeSourcePdf } from '../tests/fixtures/sourcePdf';
import { dropFiles, expectNoAxeViolations } from './support';

const FULL_WIDTH_PX = 736;
const ONE_STEP_WIDTH_PX = 810;
const LONG_PAPER_PAGES = 20;

const questionEditorPages = (page: Page) => page.locator('[data-page]');
const previewPages = (mode: Locator) => mode.getByRole('img', { name: /page \d+ of \d+$/ });
const statusBar = (mode: Locator) => mode.getByRole('region', { name: 'Preview', exact: true }).getByRole('status');

async function dropPaper(page: Page, bytes: Uint8Array) {
  await page.goto('/app');
  await dropFiles(page, [{ name: 'Midterm.pdf', bytes }]);
  await expect(page.getByRole('heading', { name: '1 paper 1 ready' })).toBeVisible();
}

async function openQuestionEditor(page: Page) {
  await dropPaper(page, samplePaperBytes());
  await page.getByRole('button', { name: 'Open Midterm.pdf' }).click();
  await page.getByRole('button', { name: 'Source PDF', exact: true }).click();
  await expect(questionEditorPages(page)).toHaveCount(2);
}

async function openPreview(page: Page, bytes = samplePaperBytes(), pageCount = 2) {
  await dropPaper(page, bytes);
  await page.getByRole('button', { name: /^Rule set: / }).click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  const showPreview = mode.getByRole('button', { name: 'Preview', exact: true });
  if (await showPreview.isVisible()) await showPreview.click();
  await expect(statusBar(mode)).toHaveText(/^Finds /);
  await expect(previewPages(mode)).toHaveCount(pageCount);
  return mode;
}

async function widthAndGap(pages: Locator) {
  const [first, second] = await Promise.all([pages.nth(0).boundingBox(), pages.nth(1).boundingBox()]);
  return { width: Math.round(first!.width), gap: Math.round(second!.y - first!.y - first!.height) };
}

const zoomIn = (page: Page) => page.getByRole('button', { name: 'Zoom in', exact: true });
const showWorksheet = (mode: Locator) => mode.getByRole('button', { name: 'Worksheet', exact: true }).click();

for (const width of [1440, 2200]) {
  test(`at ${width}px wide, pages are the same width and as far apart in both editors, at 100% and one zoom step in`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openQuestionEditor(page);
    const editorAtFull = await widthAndGap(questionEditorPages(page));
    await zoomIn(page).click();
    const editorZoomed = await widthAndGap(questionEditorPages(page));
    expect([editorAtFull.width, editorZoomed.width]).toEqual([FULL_WIDTH_PX, ONE_STEP_WIDTH_PX]);

    const mode = await openPreview(page);
    expect(await widthAndGap(previewPages(mode))).toEqual(editorAtFull);
    await showWorksheet(mode);
    expect(await widthAndGap(previewPages(mode))).toEqual(editorAtFull);
    await zoomIn(page).click();
    expect(await widthAndGap(previewPages(mode))).toEqual(editorZoomed);
  });
}

test.describe('at 390px wide', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('pages are the same width in both editors, without a zoom control', async ({ page }) => {
    await openQuestionEditor(page);
    const inEditor = await widthAndGap(questionEditorPages(page));
    await expect(zoomIn(page)).toHaveCount(0);

    const mode = await openPreview(page);
    expect(await widthAndGap(previewPages(mode))).toEqual(inEditor);
    await expect(zoomIn(page)).toHaveCount(0);
    await showWorksheet(mode);
    expect((await widthAndGap(previewPages(mode))).width).toBe(inEditor.width);
    await expect(mode.getByText('Working space is blank here: lined or grid is chosen in batch settings.')).toBeVisible();
  });
});

test('“+” and “-” zoom both views, but type as usual in a field, and the zoom buttons stay in the Tab order at the limits', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await openPreview(page);
  const zoom = mode.getByRole('toolbar', { name: 'Preview zoom' });

  await page.keyboard.press('+');
  await expect(zoom).toContainText('110%');
  await showWorksheet(mode);
  await expect(zoom).toContainText('110%');
  await page.keyboard.press('-');
  await page.keyboard.press('-');
  await expect(zoom).toContainText('90%');

  const name = mode.getByRole('textbox', { name: 'Name', exact: true });
  await name.fill('Maths');
  await name.press('End');
  await name.press('+');
  await name.press('-');
  await expect(name).toHaveValue('Maths+-');
  await expect(zoom).toContainText('90%');

  for (let zoomed = 90; zoomed > 50; zoomed -= 10) await zoom.getByRole('button', { name: 'Zoom out' }).click();
  await expect(zoom).toContainText('50%');
  await expect(zoom.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  await expect(zoom.getByRole('button', { name: 'Zoom in' })).toHaveAttribute('tabindex', '0');
  await expectNoAxeViolations(page);
});

test('opened from the Question Editor, “+” zooms the preview and leaves the Question Editor’s own zoom alone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openQuestionEditor(page);
  await page.getByRole('button', { name: /^Rule set/ }).first().click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  const mode = page.getByRole('main', { name: 'Edit “Question N (copy)”' });
  await expect(statusBar(mode)).toHaveText(/^Finds /);

  await page.keyboard.press('+');
  await expect(mode.getByRole('toolbar', { name: 'Preview zoom' })).toContainText('110%');
  await mode.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('toolbar', { name: 'Question editor tools' })).toContainText('100%');
});

test('the Working Space count sits on each Question’s bottom edge, clear of the sample paper’s text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await openPreview(page);
  const counts = mode.getByText(/^\d working spaces?$/);
  await expect(counts).toHaveText(['2 working spaces', '1 working space', '3 working spaces', '2 working spaces', '1 working space']);

  for (const count of await counts.all()) {
    await count.scrollIntoViewIfNeeded();
    await expect.poll(() => inkUnder(count)).toBe(0);
    expect(await count.evaluate((el) => {
      const pill = el.getBoundingClientRect();
      return Math.abs((pill.top + pill.bottom) / 2 - el.parentElement!.getBoundingClientRect().bottom);
    })).toBeLessThan(2);
  }
});

const inkUnder = (mark: Locator) =>
  mark.evaluate((el) => {
    const canvas = el.closest('.pdf-page')!.querySelector('canvas')!;
    if (canvas.width === 0) return -1;
    const page = canvas.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const scale = canvas.width / page.width;
    const { data } = canvas.getContext('2d')!.getImageData((box.left - page.left) * scale, (box.top - page.top) * scale, box.width * scale, box.height * scale);
    const DARK = 128;
    return data.filter((value, i) => i % 4 === 0 && value < DARK && data[i + 3] > DARK).length;
  });

test('after zooming, an Ignore Zone edge still follows the pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mode = await openPreview(page);
  await mode.getByRole('button', { name: /^Ignore zones/ }).click();
  await mode.getByRole('radio', { name: 'Manual' }).click();
  await zoomIn(page).click();
  await zoomIn(page).click();

  const sheet = (await previewPages(mode).first().boundingBox())!;
  const edge = mode.getByRole('slider', { name: 'Top ignore zone edge, page 1' });
  const handle = (await edge.boundingBox())!;
  await page.mouse.move(sheet.x + sheet.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(sheet.x + sheet.width / 2, sheet.y + sheet.height * 0.2, { steps: 4 });
  await page.mouse.up();
  await expect(edge).toHaveAttribute('aria-valuetext', /^(19\.9|20|20\.1)% of the page$/);
});

test.describe('on a screen with a device pixel ratio of 2', () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

  test('a 20-page paper is drawn at full sharpness, only near the screen, in both views', async ({ page }) => {
    const bytes = await makeSourcePdf({
      pages: Array.from({ length: LONG_PAPER_PAGES }, (_, i) => ({ lines: [{ text: `Question ${i + 1}`, x: 72, y: 100 }, { text: 'Find x.', x: 72, y: 130 }] })),
    });
    const mode = await openPreview(page, bytes, LONG_PAPER_PAGES);
    await expectSharpNearScreenOnly(mode);
    await showWorksheet(mode);
    await expectSharpNearScreenOnly(mode);
  });
});

async function expectSharpNearScreenOnly(mode: Locator) {
  const pages = previewPages(mode);
  const pixelsPerScreenPixel = (shown: Locator) =>
    shown.locator('canvas').first().evaluate((canvas: HTMLCanvasElement) => canvas.width / (canvas.getBoundingClientRect().width * devicePixelRatio));
  const drawn = () => mode.locator('canvas').evaluateAll((all) => all.filter((canvas) => (canvas as HTMLCanvasElement).width > 0).length);

  await expect.poll(() => pixelsPerScreenPixel(pages.first())).toBeGreaterThanOrEqual(1);
  expect(await drawn()).toBeLessThan(LONG_PAPER_PAGES / 2);
  await pages.last().scrollIntoViewIfNeeded();
  await expect.poll(() => pixelsPerScreenPixel(pages.last())).toBeGreaterThanOrEqual(1);
  await expect.poll(() => pixelsPerScreenPixel(pages.first())).toBe(0);
  expect(await drawn()).toBeLessThan(LONG_PAPER_PAGES / 2);
}
