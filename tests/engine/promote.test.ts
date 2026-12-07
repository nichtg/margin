import { describe, expect, it } from 'vitest';
import { buildWorksheet, hasEdits, nextQuestionId, promoteCandidate, type EditorEdits, type Plan } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

// Every Question and split Sub-part on its own Worksheet page, so each page's text is one of them.
const options = { ...defaultOptions, workingSpace: 'page' as const, keepFrontMatter: false };
const ruleSet = { ...questionNRuleSet, subPartStyles: ['(a)'], splitPolicy: { structured: true, mcq: false } };

// "Question 7" is out of sequence and the note's "Question 5" is not at the start of its line, so Margin skips both.
const sourcePdf = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Note: Question 5 is optional.', x: 72, y: 60 },
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative.', x: 72, y: 120 },
          { text: 'Question 7', x: 72, y: 300 },
          { text: '(a) Find y.', x: 90, y: 320 },
          { text: '(b) Find z.', x: 90, y: 400 },
          { text: 'Question 2', x: 72, y: 500 },
          { text: 'Sketch the graph.', x: 72, y: 520 },
        ],
      },
    ],
  });

const build = async (edits: EditorEdits, previousPlan?: Plan) => buildWorksheet(await sourcePdf(), { ruleSet, options, edits, plan: previousPlan });

// The Worksheet's text, one list per Worksheet page.
const pagesOf = async (pdf: Uint8Array | null) => (await readVisibleText(pdf!)).map((p) => p.items.map((i) => i.text));

// The edits with the skipped "Question N" made a question.
const promote = (plan: Plan, edits: EditorEdits, number: string) =>
  promoteCandidate(plan, edits, plan.rejectedCandidates.find((c) => c.number === number)!, nextQuestionId(edits));

describe('making a skipped label match a question', () => {
  it('skips both matches without edits', async () => {
    const { plan } = await build({});

    expect(plan.questions.map((q) => q.labelText)).toEqual(['Question 1', 'Question 2']);
    expect(plan.rejectedCandidates.map((c) => [c.labelText, c.reason])).toEqual([
      ['Question 5', 'not-at-line-start'],
      ['Question 7', 'out-of-sequence'],
    ]);
  });

  it('a match inside a question becomes a question of its own, with its own sub-parts', async () => {
    const { plan: first } = await build({});
    const edits = promote(first, {}, '7');
    const { plan, worksheetPdf } = await build(edits);

    expect(hasEdits(edits)).toBe(true);
    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', 'Question 1'],
      ['7', 'Question 7'],
      ['2', 'Question 2'],
    ]);
    expect(await pagesOf(worksheetPdf)).toEqual([
      ['Question 1', 'Find the derivative.'],
      ['Question 7', '(a) Find y.'],
      ['(b) Find z.'],
      ['Question 2', 'Sketch the graph.'],
    ]);
  });

  it('a match before the first question becomes the first question', async () => {
    const { plan: first } = await build({});
    const { plan, worksheetPdf } = await build(promote(first, {}, '5'));

    expect(plan.questions.map((q) => q.labelText)).toEqual(['Question 5', 'Question 1', 'Question 2']);
    expect(plan.frontMatter).toBeNull();
    expect((await pagesOf(worksheetPdf))[0]).toEqual(['Note: Question 5 is optional.']);
  });

  it('keeps promoted questions through a rebuild from the earlier plan', async () => {
    const { plan: first } = await build({});
    const once = promote(first, {}, '7');
    const { plan: second } = await build(once);
    const twice = promote(second, once, '5');
    const { plan } = await build(twice, second);

    expect(twice.added?.map((a) => a.id)).toEqual(['e1', 'e2']);
    expect(plan.questions.map((q) => q.labelText)).toEqual(['Question 5', 'Question 1', 'Question 7', 'Question 2']);
  });
});
