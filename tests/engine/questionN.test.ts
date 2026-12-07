import { describe, expect, it } from 'vitest';
import { buildWorksheet } from '../../src/engine';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const build = (source: Uint8Array) => buildWorksheet(source, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

describe('finding "Question N" Questions', () => {
  it('lists each Question in order with its number and label text', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100, font: 'Helvetica-Bold' },
            { text: 'Prove that the sum converges.', x: 72, y: 120 },
            { text: 'Question 2', x: 72, y: 300, font: 'Helvetica-Bold' },
            { text: 'Find the limit.', x: 72, y: 320 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.status).toBe('ok');
    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', 'Question 1'],
      ['2', 'Question 2'],
    ]);
  });

  it('rejects a label whose number does not follow on from the last Question, and says why', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 3', x: 72, y: 100 },
            { text: 'Question 7', x: 72, y: 200 },
            { text: 'Question 4', x: 72, y: 300 },
            { text: 'Question 4', x: 72, y: 400 },
            { text: 'Question 5', x: 72, y: 500 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.questions.map((q) => q.number)).toEqual(['3', '4', '5']);
    expect(plan.rejectedCandidates).toEqual([
      expect.objectContaining({ number: '7', labelText: 'Question 7', page: 1, reason: 'out-of-sequence' }),
      expect.objectContaining({ number: '4', labelText: 'Question 4', page: 1, reason: 'out-of-sequence' }),
    ]);
  });

  it('does not treat "see Question 2" in the middle of a sentence as a Question Label', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100 },
            { text: 'Using the result, see Question 2 for the general case.', x: 72, y: 120 },
            { text: 'Question 2', x: 72, y: 300 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.questions.map((q) => q.number)).toEqual(['1', '2']);
    expect(plan.questions[1].regions[0].top).toBeGreaterThan(280);
    expect(plan.rejectedCandidates).toEqual([
      expect.objectContaining({
        number: '2',
        lineText: 'Using the result, see Question 2 for the general case.',
        reason: 'not-at-line-start',
      }),
    ]);
  });
});

describe('reading lines made of several text pieces', () => {
  it('finds a label whose word and number are separate pieces of one line', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question', x: 72, y: 100, font: 'Helvetica-Bold' },
            { text: '1', x: 132, y: 100, font: 'Helvetica-Bold' },
            { text: 'Question', x: 72, y: 300 },
            { text: '2', x: 122, y: 300 },
            { text: '(10 marks)', x: 140, y: 300 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.questions.map((q) => q.labelText)).toEqual(['Question 1', 'Question 2']);
  });

  it('rejects a match that is a separate piece but sits mid-line', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100 },
            { text: 'As before, see', x: 72, y: 130 },
            { text: 'Question 2', x: 150, y: 130 },
            { text: 'Question 2', x: 72, y: 300 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.questions.map((q) => q.regions[0].top)).toEqual([89, 289]);
    expect(plan.rejectedCandidates).toEqual([
      expect.objectContaining({ lineText: 'As before, see Question 2', reason: 'not-at-line-start' }),
    ]);
  });
});

describe('Question regions', () => {
  it('runs each Question from its label line through its last content before the next label or the end of the document, without the blank space around it', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Instructions: answer all questions.', x: 72, y: 60 },
            { text: 'Question 1', x: 72, y: 100, size: 12 },
            { text: 'Body one', x: 72, y: 120 },
            { text: 'Question 2', x: 72, y: 600, size: 12 },
            { text: 'Body two, continued overleaf', x: 72, y: 620 },
          ],
        },
        { lines: [{ text: 'More of two', x: 72, y: 80 }, { text: 'Question 3', x: 72, y: 400, size: 12 }] },
      ],
    });

    const { plan } = await build(source);

    const regions = plan.questions.map((q) => q.regions);
    // Label tops sit one font size above the baseline; a Region ends a little
    // below its last line's descenders (a quarter of the font size).
    expect(regions).toEqual([
      [{ page: 1, top: 88, bottom: 126.75 }],
      [
        { page: 1, top: 588, bottom: 626.75 },
        { page: 2, top: 65, bottom: 86.75 },
      ],
      [{ page: 2, top: 388, bottom: 407 }],
    ]);
  });

  it('is plain serialisable data', async () => {
    const source = await makeSourcePdf({
      pages: [{ lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'see Question 9', x: 90, y: 120 }] }],
    });

    const { plan } = await build(source);

    expect(JSON.parse(JSON.stringify(plan))).toEqual(plan);
    expect(structuredClone(plan)).toEqual(plan);
  });
});
