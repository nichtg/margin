import { describe, expect, it } from 'vitest';
import { buildWorksheet } from '../../src/engine';
import { readPdfText } from '../../src/pdf/readPdfText';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { questionNRuleSet, defaultOptions } from '../support/ruleSets';

const texts = (pages: Awaited<ReturnType<typeof readPdfText>>) =>
  pages.map((p) => p.items.map((i) => [i.text, i.x, i.y]));

describe('buildWorksheet (scaffold)', () => {
  it('returns a Worksheet with the same pages and text as the Source PDF', async () => {
    const source = await makeSourcePdf({
      pageSize: [612, 792],
      pages: [
        { lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'Body one', x: 72, y: 120 }] },
        { lines: [{ text: 'Question 2', x: 72, y: 100 }] },
      ],
    });

    const { plan, worksheetPdf } = await buildWorksheet(source, questionNRuleSet, defaultOptions, {});

    expect(plan.status).toBe('ok');
    const out = await readPdfText(worksheetPdf!);
    expect(out.map((p) => [p.width, p.height])).toEqual([[612, 792], [612, 792]]);
    expect(texts(out)).toEqual([
      [['Question 1', 72, 100], ['Body one', 72, 120]],
      [['Question 2', 72, 100]],
    ]);
  });

  it('leaves the caller\'s Source PDF bytes untouched', async () => {
    const source = await makeSourcePdf({ pages: [{ lines: [{ text: 'Q1', x: 72, y: 100 }] }] });
    const before = source.slice();

    await buildWorksheet(source, questionNRuleSet, defaultOptions, {});

    expect(source).toEqual(before);
  });

  it('reports a file that is not a PDF as invalid', async () => {
    const notPdf = new TextEncoder().encode('hello, not a pdf');

    const { plan, worksheetPdf } = await buildWorksheet(notPdf, questionNRuleSet, defaultOptions, {});

    expect(plan.status).toBe('invalid');
    expect(worksheetPdf).toBeNull();
  });
});
