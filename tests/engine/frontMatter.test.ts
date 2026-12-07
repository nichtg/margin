import { describe, expect, it } from 'vitest';
import { buildWorksheet } from '../../src/engine';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { readVisibleText } from '../support/visibleText';
import { readPdfText } from '../../src/pdf/readPdfText';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

// A cover page, a formula sheet, then instructions above Question 1 on page 3.
const examPaper = () =>
  makeSourcePdf({
    pages: [
      { lines: [{ text: 'Final Examination', x: 200, y: 300, size: 20 }, { text: 'Time allowed: 2 hours', x: 200, y: 340 }] },
      { lines: [{ text: 'Formula sheet', x: 72, y: 100 }, { text: 'E = mc^2', x: 72, y: 130 }] },
      {
        lines: [
          { text: 'Answer ALL questions.', x: 72, y: 100 },
          { text: 'Question 1', x: 72, y: 200 },
          { text: 'Body one', x: 72, y: 220 },
          { text: 'Question 2', x: 72, y: 400 },
          { text: 'Body two', x: 72, y: 420 },
        ],
      },
    ],
  });

const texts = (pages: { items: { text: string }[] }[]) => pages.map((p) => p.items.map((i) => i.text));

describe('Front Matter', () => {
  it('is everything before the first Question Label: whole pages, then content above the label on its page', async () => {
    const { plan } = await buildWorksheet(await examPaper(), { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

    expect(plan.frontMatter).toEqual({
      pages: [1, 2],
      regions: [{ page: 3, top: 85, bottom: 106.75 }],
    });
  });

  it('is kept unchanged at the start of the Worksheet by default', async () => {
    const { worksheetPdf } = await buildWorksheet(await examPaper(), { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

    // Whole Front Matter pages are copied as they are, so all their text is there, in place.
    const all = await readPdfText(worksheetPdf!);
    expect(all.slice(0, 2).map((p) => p.items.map((i) => [i.text, i.y]))).toEqual([
      [['Final Examination', 300], ['Time allowed: 2 hours', 340]],
      [['Formula sheet', 100], ['E = mc^2', 130]],
    ]);
    expect(texts((await readVisibleText(worksheetPdf!)).slice(2))).toEqual([
      ['Answer ALL questions.', 'Question 1', 'Body one'],
      ['Question 2', 'Body two'],
    ]);
  });

  it('can be left out for a Batch', async () => {
    const { plan, worksheetPdf } = await buildWorksheet(await examPaper(), { ruleSet: questionNRuleSet, options: { ...defaultOptions, keepFrontMatter: false }, edits: {} });

    expect(plan.frontMatter?.pages).toEqual([1, 2]);
    expect(texts(await readVisibleText(worksheetPdf!))).toEqual([
      ['Question 1', 'Body one'],
      ['Question 2', 'Body two'],
    ]);
  });

  it('is absent when the first Question starts the document', async () => {
    const source = await makeSourcePdf({ pages: [{ lines: [{ text: 'Question 1', x: 72, y: 100 }] }] });

    const { plan } = await buildWorksheet(source, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

    expect(plan.frontMatter).toBeNull();
  });

  it('does not include a running header above the first Question', async () => {
    const source = await makeSourcePdf({
      header: { lines: [{ text: 'MA1521 Tutorial 3', x: 72, y: 40 }] },
      pages: [
        { lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'Body', x: 72, y: 120 }] },
        { lines: [{ text: 'Question 2', x: 72, y: 100 }] },
      ],
    });

    const { plan } = await buildWorksheet(source, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

    expect(plan.frontMatter).toBeNull();
  });
});
