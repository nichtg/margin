import { describe, expect, it } from 'vitest';
import { buildWorksheet, editQuestion, hasEdits, moveBoundary, nextQuestionId, splitQuestion, type EditorEdits, type Plan } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

// Every Question and split Sub-part on its own Worksheet page, so each page's text is one of them.
const options = { ...defaultOptions, workingSpace: 'page' as const, keepFrontMatter: false };
const ruleSet = { ...questionNRuleSet, subPartStyles: ['(a)'], splitPolicy: { structured: true, mcq: false } };

// Two pages; Question 2 runs over the page break. Text y is the baseline, so a line's top is about 10pt above it.
const sourcePdf = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Find the derivative.', x: 72, y: 120 },
          { text: 'Then find its roots.', x: 72, y: 300 },
          { text: 'Question 2', x: 72, y: 500 },
          { text: 'Sketch the graph.', x: 72, y: 520 },
        ],
      },
      {
        lines: [
          { text: 'Label both axes.', x: 72, y: 100 },
          { text: 'Question 3', x: 72, y: 400 },
          { text: '(a) State the rule.', x: 90, y: 420 },
          { text: '(b) Prove it.', x: 90, y: 600 },
        ],
      },
    ],
  });

const build = async (edits: EditorEdits, previousPlan?: Plan) => buildWorksheet(await sourcePdf(), { ruleSet, options, edits, plan: previousPlan });

// The Worksheet's text, one list per Worksheet page.
const pagesOf = async (pdf: Uint8Array | null) => (await readVisibleText(pdf!)).map((p) => p.items.map((i) => i.text));

describe('moving where a Question starts or ends', () => {
  it('without edits, keeps each Question to its own detected content', async () => {
    const { worksheetPdf } = await build({});

    expect(await pagesOf(worksheetPdf)).toEqual([
      ['Question 1', 'Find the derivative.', 'Then find its roots.'],
      ['Question 2', 'Sketch the graph.', 'Label both axes.'],
      ['Question 3', '(a) State the rule.'],
      ['(b) Prove it.'],
    ]);
  });

  it('a moved end and start hand the content between them to the next Question', async () => {
    const edits: EditorEdits = { questions: { d1: { end: { page: 1, top: 200 } }, d2: { start: { page: 1, top: 200 } } } };
    const { plan, worksheetPdf } = await build(edits);

    expect(plan.questions.map((q) => q.regions.map((r) => r.page))).toEqual([[1], [1, 2], [2]]);
    expect(await pagesOf(worksheetPdf)).toEqual([
      ['Question 1', 'Find the derivative.'],
      ['Then find its roots.', 'Question 2', 'Sketch the graph.', 'Label both axes.'],
      ['Question 3', '(a) State the rule.'],
      ['(b) Prove it.'],
    ]);
  });

  it('moves a boundary across a page break', async () => {
    const at = { page: 2, top: 50 };
    const { plan, worksheetPdf } = await build({ questions: { d1: { end: at }, d2: { start: at } } });

    expect(plan.questions.map((q) => q.regions.map((r) => r.page))).toEqual([[1], [2], [2]]);
    expect(await pagesOf(worksheetPdf)).toEqual([
      ['Question 1', 'Find the derivative.', 'Then find its roots.', 'Question 2', 'Sketch the graph.'],
      ['Label both axes.'],
      ['Question 3', '(a) State the rule.'],
      ['(b) Prove it.'],
    ]);
  });

  it('leaves out what falls after the last Question once its end moves up', async () => {
    const { plan, worksheetPdf } = await build({ questions: { d3: { end: { page: 2, top: 500 } } } });

    expect(plan.questions[2]).toMatchObject({ kind: 'plain', subParts: [] });
    expect((await pagesOf(worksheetPdf)).at(-1)).toEqual(['Question 3', '(a) State the rule.']);
  });

  it('puts what comes before a moved first start in the Front Matter', async () => {
    const edits: EditorEdits = { questions: { d1: { start: { page: 1, top: 200 } } } };
    const { plan, worksheetPdf } = await buildWorksheet(await sourcePdf(), { ruleSet, options: { ...options, keepFrontMatter: true }, edits });

    expect(plan.frontMatter?.regions.map((r) => r.page)).toEqual([1]);
    expect((await pagesOf(worksheetPdf)).slice(0, 2)).toEqual([['Question 1', 'Find the derivative.'], ['Then find its roots.']]);
  });

  it('applies moves again on a rebuild from the Plan, and undoes them once they are dropped', async () => {
    const edits: EditorEdits = { questions: { d1: { end: { page: 1, top: 200 } }, d2: { start: { page: 1, top: 200 } } } };
    const first = await build({});
    const moved = await build(edits, first.plan);
    const again = await build(edits, moved.plan);
    const back = await build({}, again.plan);

    expect(await pagesOf(again.worksheetPdf)).toEqual(await pagesOf(moved.worksheetPdf));
    expect(back.plan.questions).toEqual(first.plan.questions);
    expect(await pagesOf(back.worksheetPdf)).toEqual(await pagesOf(first.worksheetPdf));
    expect(hasEdits(edits)).toBe(true);
  });
});

describe('moving a boundary between two Questions', () => {
  it('moves the end of one and the start of the next together', async () => {
    const { plan } = await build({});
    const edits = moveBoundary(plan, {}, { id: 'd1', edge: 'end', to: { page: 1, top: 200 } });

    expect(edits.questions).toEqual({ d1: { end: { page: 1, top: 200 } }, d2: { start: { page: 1, top: 200 } } });
    expect(moveBoundary(plan, {}, { id: 'd2', edge: 'start', to: { page: 1, top: 200 } })).toEqual(edits);
  });

  it('moves only the first start or the last end, which no other Question shares', async () => {
    const { plan } = await build({});

    expect(moveBoundary(plan, {}, { id: 'd1', edge: 'start', to: { page: 1, top: 200 } }).questions).toEqual({ d1: { start: { page: 1, top: 200 } } });
    expect(moveBoundary(plan, {}, { id: 'd3', edge: 'end', to: { page: 2, top: 500 } }).questions).toEqual({ d3: { end: { page: 2, top: 500 } } });
  });

  it('refuses a move that would leave a Question with nothing in it', async () => {
    const { plan } = await build({});

    // Question 2 starts on page 1 and Question 3 on page 2, so this would swallow Question 2 whole.
    expect(moveBoundary(plan, {}, { id: 'd1', edge: 'end', to: { page: 2, top: 450 } })).toEqual({});
  });

  it('has no edits left once a boundary is moved back where Margin found it', async () => {
    const { plan } = await build({});
    const moved = moveBoundary(plan, {}, { id: 'd1', edge: 'end', to: { page: 1, top: 200 } });
    const movedPlan = (await build(moved, plan)).plan;
    const back = moveBoundary(movedPlan, moved, { id: 'd2', edge: 'start', to: plan.questions[1].regions[0] });

    expect(hasEdits(back)).toBe(false);
  });
});

describe('editing one Question’s start or end', () => {
  it('sets it, and drops it again once it is back where Margin found it', async () => {
    const { plan } = await build({});
    const moved = editQuestion(plan, {}, 'd3', { end: { page: 2, top: 500 } });

    const last = plan.questions[2].regions.at(-1)!;

    expect(moved.questions).toEqual({ d3: { end: { page: 2, top: 500 } } });
    expect(hasEdits(editQuestion(plan, moved, 'd3', { end: { page: last.page, top: last.bottom } }))).toBe(false);
  });
});

describe('splitting a Question in two', () => {
  it('cuts the Question at the point and adds a new Question with its own id', async () => {
    const { plan } = await build({});
    const id = nextQuestionId({});
    const edits = splitQuestion(plan, {}, { id: 'd2', at: { page: 2, top: 50 }, newId: id });
    const { plan: split, worksheetPdf } = await build(edits, plan);

    expect(split.questions.map((q) => q.id)).toEqual(['d1', 'd2', id, 'd3']);
    expect(id).not.toMatch(/^d/);
    expect(split.questions[2].labelText).toBe('Question 2 (split)');
    expect(await pagesOf(worksheetPdf)).toEqual([
      ['Question 1', 'Find the derivative.', 'Then find its roots.'],
      ['Question 2', 'Sketch the graph.'],
      ['Label both axes.'],
      ['Question 3', '(a) State the rule.'],
      ['(b) Prove it.'],
    ]);
  });

  it('shares the Sub-parts out between the two halves', async () => {
    const { plan } = await build({});
    const { plan: split, worksheetPdf } = await build(splitQuestion(plan, {}, { id: 'd3', at: { page: 2, top: 500 }, newId: 'e1' }), plan);

    expect(split.questions.slice(2).map((q) => [q.id, q.kind, q.subParts.length])).toEqual([
      ['d3', 'plain', 0],
      ['e1', 'plain', 0],
    ]);
    expect((await pagesOf(worksheetPdf)).slice(-2)).toEqual([['Question 3', '(a) State the rule.'], ['(b) Prove it.']]);
  });

  it('keeps the new Question through rebuilds, and lets it be moved and discarded like any other', async () => {
    const { plan } = await build({});
    const split = splitQuestion(plan, {}, { id: 'd2', at: { page: 2, top: 50 }, newId: 'e1' });
    const once = (await build(split, plan)).plan;
    const moved = moveBoundary(once, split, { id: 'e1', edge: 'start', to: { page: 1, top: 510 } });
    const movedPlan = await build(moved, once);
    const discarded = await build({ ...moved, questions: { ...moved.questions, e1: { discarded: true } } }, movedPlan.plan);

    expect(movedPlan.plan.questions.map((q) => q.id)).toEqual(['d1', 'd2', 'e1', 'd3']);
    expect((await pagesOf(movedPlan.worksheetPdf)).slice(1, 3)).toEqual([['Question 2'], ['Sketch the graph.', 'Label both axes.']]);
    expect((await pagesOf(discarded.worksheetPdf)).slice(1, 2)).toEqual([['Question 2', 'Sketch the graph.', 'Label both axes.']]);
  });

  it('mints ids that no edit uses yet', () => {
    const edits = { added: [{ id: 'e1', name: { number: '1', labelText: 'Q' }, start: { page: 1, top: 0 }, end: { page: 1, top: 9 } }] };

    expect(nextQuestionId({})).toBe('e1');
    expect(nextQuestionId(edits)).toBe('e2');
  });

  it('ignores a split outside the Question', async () => {
    const { plan } = await build({});

    expect(splitQuestion(plan, {}, { id: 'd1', at: { page: 2, top: 50 }, newId: 'e1' })).toEqual({});
  });
});

