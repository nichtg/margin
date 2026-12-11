import { describe, expect, it } from 'vitest';
import { buildWorksheet, editQuestion, hasEdits, moveBoundary, nextQuestionId, splitQuestion, stepBoundary, type EditorEdits, type Plan } from '../../src/engine';
import { readPdfGraphics } from '../../src/pdf/readPdfGraphics';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const options = { ...defaultOptions, workingSpace: 'page' as const, keepFrontMatter: false };
const ruleSet = { ...questionNRuleSet, subPartStyles: ['(a)'], splitPolicy: { structured: true, mcq: false } };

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

const build = async (edits: EditorEdits, previousPlan?: Plan) => buildWorksheet(await sourcePdf(), { ruleSet, options, edits, previousPlan });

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

  it('joins the next Question when an end is dropped inside the Question after it, making the one passed "Not a question"', async () => {
    const { plan } = await build({});
    const edits = moveBoundary(plan, {}, { id: 'd1', edge: 'end', to: { page: 2, top: 450 } });
    const joined = await build(edits, plan);

    expect(edits.questions).toEqual({ d2: { discarded: true, end: { page: 2, top: 450 } }, d3: { start: { page: 2, top: 450 } } });
    expect(joined.plan.questions.map((q) => q.discarded)).toEqual([false, true, false]);
    expect((await pagesOf(joined.worksheetPdf))[0]).toEqual([
      'Question 1',
      'Find the derivative.',
      'Then find its roots.',
      'Question 2',
      'Sketch the graph.',
      'Label both axes.',
      'Question 3',
      '(a) State the rule.',
    ]);
  });

  it('joins every Question below when an end is dropped past the last one', async () => {
    const { plan } = await build({});
    const edits = moveBoundary(plan, {}, { id: 'd1', edge: 'end', to: { page: 2, top: 700 } });
    const joined = await build(edits, plan);

    expect(edits.questions).toEqual({ d2: { discarded: true }, d3: { discarded: true, end: { page: 2, top: 700 } } });
    expect(joined.plan.questions.map((q) => q.discarded)).toEqual([false, true, true]);
  });

  it('moves the end of the joined run when the same end is dragged again', async () => {
    const { plan } = await build({});
    const edits = moveBoundary(plan, {}, { id: 'd1', edge: 'end', to: { page: 2, top: 450 } });
    const joinedPlan = (await build(edits, plan)).plan;

    expect(moveBoundary(joinedPlan, edits, { id: 'd1', edge: 'end', to: { page: 2, top: 500 } }).questions).toEqual({
      d2: { discarded: true, end: { page: 2, top: 500 } },
      d3: { start: { page: 2, top: 500 } },
    });
  });

  it('refuses to drag a start up past the Question above, which "Not a question" can’t join', async () => {
    const { plan } = await build({});

    expect(moveBoundary(plan, {}, { id: 'd3', edge: 'start', to: { page: 1, top: 50 } })).toEqual({});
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
    expect(split.questions[2].labelText).toBe('Question 2(a)');
    expect(await pagesOf(worksheetPdf)).toEqual([
      ['Question 1', 'Find the derivative.', 'Then find its roots.'],
      ['Question 2', 'Sketch the graph.'],
      ['Label both axes.'],
      ['Question 3', '(a) State the rule.'],
      ['(b) Prove it.'],
    ]);
  });

  it('letters the parts cut from a Question in page order, so cutting it again never repeats a name', async () => {
    const { plan } = await build({});
    const lower = splitQuestion(plan, {}, { id: 'd2', at: { page: 2, top: 50 }, newId: 'e1' });
    const once = (await build(lower, plan)).plan;
    const upper = splitQuestion(once, lower, { id: 'd2', at: { page: 1, top: 508 }, newId: 'e2' });
    const twice = (await build(upper, once)).plan;
    const again = splitQuestion(twice, upper, { id: 'e1', at: { page: 2, top: 70 }, newId: 'e3' });
    const thrice = (await build(again, twice)).plan;

    expect(twice.questions.map((q) => [q.id, q.labelText, q.number])).toEqual([
      ['d1', 'Question 1', '1'],
      ['d2', 'Question 2', '2'],
      ['e2', 'Question 2(a)', '2'],
      ['e1', 'Question 2(b)', '2'],
      ['d3', 'Question 3', '3'],
    ]);
    expect(thrice.questions.map((q) => q.labelText)).toEqual(['Question 1', 'Question 2', 'Question 2(a)', 'Question 2(b)', 'Question 2(c)', 'Question 3']);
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


describe('moving an edge one block per tap', () => {
  it('Earlier on an end hands the Question’s last block to the next Question', async () => {
    const { plan } = await build({});
    const { worksheetPdf } = await build(stepBoundary(plan, {}, { id: 'd1', edge: 'end', direction: 'earlier' }), plan);

    expect((await pagesOf(worksheetPdf)).slice(0, 2)).toEqual([
      ['Question 1', 'Find the derivative.'],
      ['Then find its roots.', 'Question 2', 'Sketch the graph.', 'Label both axes.'],
    ]);
  });

  it('Later on a start hands the Question’s first block to the Question before', async () => {
    const { plan } = await build({});
    const { worksheetPdf } = await build(stepBoundary(plan, {}, { id: 'd2', edge: 'start', direction: 'later' }), plan);

    expect((await pagesOf(worksheetPdf)).slice(0, 2)).toEqual([
      ['Question 1', 'Find the derivative.', 'Then find its roots.', 'Question 2'],
      ['Sketch the graph.', 'Label both axes.'],
    ]);
  });

  it('steps across a page break, one block each tap', async () => {
    const { plan } = await build({});
    const once = stepBoundary(plan, {}, { id: 'd2', edge: 'end', direction: 'earlier' });
    const oncePlan = (await build(once, plan)).plan;
    const twice = await build(stepBoundary(oncePlan, once, { id: 'd2', edge: 'end', direction: 'earlier' }), oncePlan);

    expect((await pagesOf(twice.worksheetPdf)).slice(1, 3)).toEqual([['Question 2'], ['Sketch the graph.', 'Label both axes.', 'Question 3', '(a) State the rule.']]);
  });

  it('Later on the last end takes in the next block left out of the Worksheet', async () => {
    const { plan } = await build({});
    const shortened = stepBoundary(plan, {}, { id: 'd3', edge: 'end', direction: 'earlier' });
    const shortPlan = (await build(shortened, plan)).plan;
    const { worksheetPdf } = await build(stepBoundary(shortPlan, shortened, { id: 'd3', edge: 'end', direction: 'later' }), shortPlan);

    expect(await pagesOf(worksheetPdf)).toEqual(await pagesOf((await build({})).worksheetPdf));
  });

  it('refuses a step that would leave a Question empty, or that has no block to go to', async () => {
    const { plan } = await build({});
    const once = stepBoundary(plan, {}, { id: 'd1', edge: 'end', direction: 'earlier' });
    const oncePlan = (await build(once, plan)).plan;
    const twice = stepBoundary(oncePlan, once, { id: 'd1', edge: 'end', direction: 'earlier' });
    const { plan: twicePlan, worksheetPdf } = await build(twice, oncePlan);

    expect((await pagesOf(worksheetPdf))[0]).toEqual(['Question 1']);
    expect(stepBoundary(twicePlan, twice, { id: 'd1', edge: 'end', direction: 'earlier' })).toBe(twice);
    expect(stepBoundary(plan, once, { id: 'd3', edge: 'end', direction: 'later' })).toBe(once);
  });

  it('Earlier on an end that joined the next Question steps back from where the join ends', async () => {
    const { plan } = await build({});
    const joined = moveBoundary(plan, {}, { id: 'd1', edge: 'end', to: { page: 2, top: 450 } });
    const joinedPlan = (await build(joined, plan)).plan;
    const { worksheetPdf } = await build(stepBoundary(joinedPlan, joined, { id: 'd1', edge: 'end', direction: 'earlier' }), joinedPlan);

    expect(await pagesOf(worksheetPdf)).toEqual([
      ['Question 1', 'Find the derivative.', 'Then find its roots.', 'Question 2', 'Sketch the graph.', 'Label both axes.', 'Question 3'],
      ['(a) State the rule.'],
      ['(b) Prove it.'],
    ]);
  });

  it('keeps each Question’s Working Space after its last content', async () => {
    const lined = { ...options, workingSpaceStyle: 'lined' as const };
    const { plan } = await buildWorksheet(await sourcePdf(), { ruleSet, options: lined, edits: {} });
    const edits = stepBoundary(plan, {}, { id: 'd1', edge: 'end', direction: 'earlier' });
    const { worksheetPdf } = await buildWorksheet(await sourcePdf(), { ruleSet, options: lined, edits, previousPlan: plan });
    const text = await readVisibleText(worksheetPdf!);
    const graphics = await readPdfGraphics(worksheetPdf!);

    for (const [i, { items }] of text.slice(0, 2).entries()) {
      const lastContent = Math.max(...items.map((item) => item.y));
      const ruled = graphics[i].graphics.filter((g) => g.kind === 'path');
      expect(ruled.length).toBeGreaterThan(0);
      expect(Math.min(...ruled.map((g) => g.top))).toBeGreaterThan(lastContent);
    }
  });
});
