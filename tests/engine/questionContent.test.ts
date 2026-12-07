import { describe, expect, it } from 'vitest';
import { buildWorksheet } from '../../src/engine';
import { makeSourcePdf, type FixtureLine } from '../fixtures/sourcePdf';
import { countImagesPerPage } from '../support/pdfImages';
import { readVisibleText } from '../support/visibleText';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const options = { ...defaultOptions, keepFrontMatter: false };
const build = (source: Uint8Array) => buildWorksheet(source, { ruleSet: questionNRuleSet, options, edits: {} });
const texts = (pages: { items: { text: string }[] }[]) => pages.map((p) => p.items.map((i) => i.text));

describe('a Question crossing a page break', () => {
  it('is one continuous block on the Worksheet, without the footer and header between its pieces', async () => {
    const source = await makeSourcePdf({
      header: { lines: [{ text: 'EE2026 Tutorial 2', x: 72, y: 40 }] },
      footer: { lines: [{ text: 'Page {page} of {pages}', x: 260, y: 815, size: 9 }] },
      pages: [
        { lines: [{ text: 'Question 1', x: 72, y: 600 }, { text: 'Part one', x: 72, y: 620 }] },
        { lines: [{ text: 'Part two', x: 72, y: 100 }, { text: 'Question 2', x: 72, y: 300 }] },
      ],
    });

    const { plan, worksheetPdf } = await build(source);

    expect(plan.questions[0].regions).toEqual([
      { page: 1, top: 589, bottom: 626.75 },
      { page: 2, top: 85, bottom: 106.75 },
    ]);
    const [first] = await readVisibleText(worksheetPdf!);
    // Placed back to back: "Part two" sits right below "Part one", at the gap the trimmed Regions leave.
    expect(first.items.map((i) => [i.text, i.y])).toEqual([
      ['Question 1', 47],
      ['Part one', 67],
      ['Part two', 67 + 2.75 + 4 + 4 + 11],
    ]);
  });
});

describe('a Question taller than a Worksheet page', () => {
  it('continues onto the next page, breaking between lines, with nothing lost', async () => {
    const body: FixtureLine[] = Array.from({ length: 38 }, (_, i) => ({ text: `Line ${i + 1}`, x: 72, y: 60 + i * 20 }));
    const source = await makeSourcePdf({
      pages: [
        { lines: [{ text: 'Question 1', x: 72, y: 40 }, ...body] },
        { lines: body.map((l) => ({ ...l, text: `More ${l.text}` })) },
      ],
    });

    const { worksheetPdf } = await build(source);
    const pages = await readVisibleText(worksheetPdf!);

    expect(texts(pages).flat()).toEqual(['Question 1', ...body.map((l) => l.text), ...body.map((l) => `More ${l.text}`)]);
    for (const page of pages) {
      for (const item of page.items) {
        expect(item.y - item.size).toBeGreaterThanOrEqual(36 - 0.5);
        expect(item.y).toBeLessThanOrEqual(page.height - 36);
      }
    }
    expect(pages.length).toBeGreaterThanOrEqual(3);
  });
});

describe('what a Question holds', () => {
  it('is the full band between its label and the next, so a Question made of pasted images is complete', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100 },
            { text: 'Question 2', x: 72, y: 600 },
          ],
          images: [
            { x: 72, y: 120, width: 400, height: 200 },
            { x: 72, y: 340, width: 400, height: 150 },
          ],
        },
      ],
    });

    const { plan, worksheetPdf } = await build(source);

    expect(plan.questions[0].regions).toEqual([{ page: 1, top: 89, bottom: 494 }]);
    expect((await countImagesPerPage(worksheetPdf!))[0]).toBe(2);
  });

  it('starts with a short heading set apart directly above its label', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100 },
            { text: 'Simplify the expression.', x: 72, y: 120 },
            { text: 'Karnaugh maps', x: 72, y: 300, font: 'Helvetica-Bold', size: 13 },
            { text: 'Question 2', x: 72, y: 322 },
            { text: 'Draw the map.', x: 72, y: 342 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.questions[1].regions[0].top).toBe(287);
    expect(plan.questions[0].regions[0].bottom).toBeLessThan(287);
  });

  it('keeps the last line of a paragraph with its own Question', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100 },
            { text: 'Show that the series', x: 72, y: 120 },
            { text: 'converges', x: 72, y: 136 },
            { text: 'Question 2', x: 72, y: 170 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.questions[1].regions[0].top).toBe(159);
  });
});
