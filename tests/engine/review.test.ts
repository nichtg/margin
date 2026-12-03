import { describe, expect, it } from 'vitest';
import { buildWorksheet, type ReviewOverrides } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf, type FixtureLine } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const options = { ...defaultOptions, keepFrontMatter: false };
const ruleSet = { ...questionNRuleSet, subPartStyles: ['(a)'], splitPolicy: { structured: true, mcq: false } };

// "Question 2" at line start is really a cross-reference inside Question 1.
const source: FixtureLine[] = [
  { text: 'Question 1', x: 40, y: 100 },
  { text: 'Prove the result below, then use it as in', x: 40, y: 116 },
  { text: 'Question 2 of the previous tutorial.', x: 40, y: 132 },
  { text: '(a)', x: 56, y: 160 },
  { text: 'State the theorem.', x: 80, y: 160 },
  { text: '(b)', x: 56, y: 180 },
  { text: 'Prove it.', x: 80, y: 180 },
  { text: 'Question 3', x: 40, y: 260 },
  { text: 'Simplify the expression.', x: 40, y: 276 },
];

const build = async (overrides: ReviewOverrides) =>
  buildWorksheet(await makeSourcePdf({ pages: [{ lines: source }] }), ruleSet, options, overrides);

const worksheetLines = async (pdf: Uint8Array) =>
  (await readVisibleText(pdf)).flatMap((p) => p.items.map((i) => ({ text: i.text, page: p.pageNumber, y: i.y })));

describe('Review overrides', () => {
  it('without overrides, takes the cross-reference as a Question', async () => {
    const { plan } = await build({});

    expect(plan.questions.map((q) => [q.number, q.discarded])).toEqual([
      ['1', false],
      ['2', false],
      ['3', false],
    ]);
  });

  it('keeps a discarded Question in the Plan, marked discarded, with everything else unchanged', async () => {
    const before = (await build({})).plan;
    const after = (await build({ discarded: ['2'] })).plan;

    expect(after.questions.map((q) => [q.number, q.discarded])).toEqual([
      ['1', false],
      ['2', true],
      ['3', false],
    ]);
    expect({ ...after, questions: after.questions.map((q) => ({ ...q, discarded: false })) }).toEqual(before);
  });

  it("puts a discarded Question's content back into the Question before it, with no Working Space between", async () => {
    const { worksheetPdf } = await build({ discarded: ['2'] });
    const lines = await worksheetLines(worksheetPdf!);
    const at = (text: string) => lines.find((l) => l.text === text)!;

    expect(lines.map((l) => l.text)).toEqual(source.map((l) => l.text));
    // Question 1 runs straight on into what was "Question 2", as in the Source PDF.
    expect(at('Question 2 of the previous tutorial.').page).toBe(at('Question 1').page);
    expect(at('Question 2 of the previous tutorial.').y - at('Prove the result below, then use it as in').y).toBeCloseTo(16, 0);
  });

  it('leaves a discarded first Question out along with Front Matter when Front Matter is off', async () => {
    const { worksheetPdf } = await build({ discarded: ['1'] });
    const lines = await worksheetLines(worksheetPdf!);

    expect(lines.map((l) => l.text)).toEqual(source.slice(2).map((l) => l.text));
  });

  it('keeps a discarded first Question as Front Matter when Front Matter is kept, with no Working Space after it', async () => {
    const { worksheetPdf } = await buildWorksheet(
      await makeSourcePdf({ pages: [{ lines: [{ text: 'Answer all Questions.', x: 40, y: 60 }, ...source] }] }),
      ruleSet,
      { ...options, keepFrontMatter: true },
      { discarded: ['1'] },
    );
    const lines = await worksheetLines(worksheetPdf!);
    const at = (text: string) => lines.find((l) => l.text === text)!;

    expect(lines.map((l) => l.text)).toEqual(['Answer all Questions.', ...source.map((l) => l.text)]);
    // Front Matter runs straight on into what was Question 1, with no Working Space between.
    expect(at('Question 1').page).toBe(at('Answer all Questions.').page);
    expect(at('Question 1').y - at('Answer all Questions.').y).toBeLessThan(40);
  });

  it('rebuilds from an existing Plan without detecting Questions again', async () => {
    const bytes = await makeSourcePdf({ pages: [{ lines: source }] });
    const first = await buildWorksheet(bytes, ruleSet, options, {});
    // Detection with this Rule Set would find no Questions at all.
    const changed = { ...ruleSet, questionLabel: { ...ruleSet.questionLabel, words: ['Exercise'] } };

    const again = await buildWorksheet(bytes, changed, options, { discarded: ['2'] }, first.plan);

    expect(again.plan).toEqual((await build({ discarded: ['2'] })).plan);
    expect(await worksheetLines(again.worksheetPdf!)).toEqual(await worksheetLines((await build({ discarded: ['2'] })).worksheetPdf!));
  });

  it('gives a flipped Question one Working Space instead of one per Sub-part', async () => {
    const split = await worksheetLines((await build({})).worksheetPdf!);
    const flipped = await worksheetLines((await build({ splitFlips: ['2'] })).worksheetPdf!);
    const gap = (lines: { text: string; page: number; y: number }[]) => {
      const a = lines.find((l) => l.text === 'State the theorem.')!;
      const b = lines.find((l) => l.text === 'Prove it.')!;
      return { samePage: a.page === b.page, distance: b.y - a.y };
    };

    expect(gap(split).samePage && gap(split).distance < 40).toBe(false);
    expect(gap(flipped)).toEqual({ samePage: true, distance: 20 });
  });
});
