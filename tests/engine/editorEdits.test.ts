import { describe, expect, it } from 'vitest';
import { buildWorksheet, editQuestion, hasEdits, type EditorEdits, type Plan } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf, type FixtureLine } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const options = { ...defaultOptions, keepFrontMatter: false };
const ruleSet = { ...questionNRuleSet, subPartStyles: ['(a)'], splitPolicy: { structured: true, mcq: false } };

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

const sourcePdf = () => makeSourcePdf({ pages: [{ lines: source }] });

const build = async (edits: EditorEdits, previousPlan?: Plan) => buildWorksheet(await sourcePdf(), { ruleSet, options, edits, previousPlan });

async function idOf(number: string): Promise<string> {
  return (await build({})).plan.questions.find((q) => q.number === number)!.id;
}

const discard = (id: string): EditorEdits => ({ questions: { [id]: { discarded: true } } });

const worksheetLines = async (pdf: Uint8Array) =>
  (await readVisibleText(pdf)).flatMap((p) => p.items.map((i) => ({ text: i.text, page: p.pageNumber, y: i.y })));

describe('question identities', () => {
  it('gives every Question Margin finds its own id', async () => {
    const ids = (await build({})).plan.questions.map((q) => q.id);

    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) expect(id).toMatch(/\S/);
  });

  it('keeps every id through a rebuild from the Plan, with edits or without', async () => {
    const first = await build({});
    const ids = first.plan.questions.map((q) => q.id);

    const edited = await build(discard(ids[1]), first.plan);
    const back = await build({}, edited.plan);

    expect(edited.plan.questions.map((q) => q.id)).toEqual(ids);
    expect(back.plan.questions.map((q) => q.id)).toEqual(ids);
  });

  it('gives the same ids when the same paper is detected again', async () => {
    expect((await build({})).plan.questions.map((q) => q.id)).toEqual((await build({})).plan.questions.map((q) => q.id));
  });
});

describe('editor edits', () => {
  it('without edits, takes the cross-reference as a Question', async () => {
    const { plan } = await build({});

    expect(plan.questions.map((q) => [q.number, q.discarded])).toEqual([
      ['1', false],
      ['2', false],
      ['3', false],
    ]);
  });

  it('keeps a discarded Question in the Plan, marked discarded, with everything else unchanged', async () => {
    const before = (await build({})).plan;
    const after = (await build(discard(await idOf('2')))).plan;

    expect(after.questions.map((q) => [q.number, q.discarded])).toEqual([
      ['1', false],
      ['2', true],
      ['3', false],
    ]);
    expect({ ...after, questions: after.questions.map((q) => ({ ...q, discarded: false })) }).toEqual(before);
  });

  it("puts a discarded Question's content back into the Question before it, with no Working Space between", async () => {
    const { worksheetPdf } = await build(discard(await idOf('2')));
    const lines = await worksheetLines(worksheetPdf!);
    const at = (text: string) => lines.find((l) => l.text === text)!;

    expect(lines.map((l) => l.text)).toEqual(source.map((l) => l.text));
    expect(at('Question 2 of the previous tutorial.').page).toBe(at('Question 1').page);
    expect(at('Question 2 of the previous tutorial.').y - at('Prove the result below, then use it as in').y).toBeCloseTo(16, 0);
  });

  it('leaves a discarded first Question out along with Front Matter when Front Matter is off', async () => {
    const { worksheetPdf } = await build(discard(await idOf('1')));
    const lines = await worksheetLines(worksheetPdf!);

    expect(lines.map((l) => l.text)).toEqual(source.slice(2).map((l) => l.text));
  });

  it('keeps a discarded first Question as Front Matter when Front Matter is kept, with no Working Space after it', async () => {
    const { worksheetPdf } = await buildWorksheet(await makeSourcePdf({ pages: [{ lines: [{ text: 'Answer all Questions.', x: 40, y: 60 }, ...source] }] }), {
      ruleSet,
      options: { ...options, keepFrontMatter: true },
      edits: discard(await idOf('1')),
    });
    const lines = await worksheetLines(worksheetPdf!);
    const at = (text: string) => lines.find((l) => l.text === text)!;

    expect(lines.map((l) => l.text)).toEqual(['Answer all Questions.', ...source.map((l) => l.text)]);
    expect(at('Question 1').page).toBe(at('Answer all Questions.').page);
    expect(at('Question 1').y - at('Answer all Questions.').y).toBeLessThan(40);
  });

  it('rebuilds from an existing Plan without detecting Questions again', async () => {
    const bytes = await sourcePdf();
    const first = await buildWorksheet(bytes, { ruleSet, options, edits: {} });
    const edits = discard(first.plan.questions[1].id);
    const changed = { ...ruleSet, questionLabel: { ...ruleSet.questionLabel, words: ['Exercise'] } };

    const again = await buildWorksheet(bytes, { ruleSet: changed, options, edits, previousPlan: first.plan });

    expect(again.plan).toEqual((await build(edits)).plan);
    expect(await worksheetLines(again.worksheetPdf!)).toEqual(await worksheetLines((await build(edits)).worksheetPdf!));
  });

  it('applies edits afresh on each rebuild, so dropping an edit brings back what Margin found', async () => {
    const first = await build({});
    const edited = await build(discard(first.plan.questions[1].id), first.plan);

    const undone = await build({}, edited.plan);

    expect(undone.plan).toEqual(first.plan);
    expect(await worksheetLines(undone.worksheetPdf!)).toEqual(await worksheetLines(first.worksheetPdf!));
  });

  it('gives a Question one Working Space instead of one per Sub-part when the student merges its Sub-parts', async () => {
    const split = await worksheetLines((await build({})).worksheetPdf!);
    const whole = await worksheetLines((await build({ questions: { [await idOf('2')]: { subPartSplits: { 1: false } } } })).worksheetPdf!);
    const gap = (lines: { text: string; page: number; y: number }[]) => {
      const a = lines.find((l) => l.text === 'State the theorem.')!;
      const b = lines.find((l) => l.text === 'Prove it.')!;
      return { samePage: a.page === b.page, distance: b.y - a.y };
    };

    expect(gap(split).samePage && gap(split).distance < 40).toBe(false);
    expect(gap(whole)).toEqual({ samePage: true, distance: 20 });
  });

  it('ignores a boundary the Question does not have, and edits for a Question that is not in the Plan', async () => {
    const before = (await build({})).plan;
    const { plan } = await build({
      questions: { [await idOf('2')]: { subPartSplits: { 0: false, 2: false } }, [await idOf('3')]: { subPartSplits: { 1: true } }, 'no-such-question': { discarded: true } },
    });

    expect(plan).toEqual(before);
  });
});

describe('making editor edits', () => {
  it('records a change to one Question, leaving the edits it was given untouched', async () => {
    const { plan } = await build({});
    const [one, two] = plan.questions.map((q) => q.id);
    const before: EditorEdits = discard(one);

    const after = editQuestion(plan, before, two, { subPartSplits: { 1: false } });

    expect(after).toEqual({ questions: { [one]: { discarded: true }, [two]: { subPartSplits: { 1: false } } } });
    expect(before).toEqual(discard(one));
    expect(hasEdits(after)).toBe(true);
  });

  it('forgets a change that puts a Question back as Margin found it, so no edits are left', async () => {
    const { plan } = await build({});
    const two = plan.questions[1].id;

    const edits = editQuestion(
      plan,
      editQuestion(plan, {}, two, { subPartSplits: { 1: false }, discarded: true }),
      two,
      { subPartSplits: { 1: true }, discarded: false },
    );

    expect(edits).toEqual({ questions: {} });
    expect(hasEdits(edits)).toBe(false);
    expect(hasEdits({})).toBe(false);
  });
});

describe('merging and splitting Sub-parts at each boundary', () => {
  const parts: FixtureLine[] = [
    { text: 'Question 1', x: 40, y: 100 },
    { text: 'Answer each part.', x: 40, y: 116 },
    { text: '(a)', x: 56, y: 140 },
    { text: 'Define a stack.', x: 80, y: 140 },
    { text: '(b)', x: 56, y: 160 },
    { text: 'Define a queue.', x: 80, y: 160 },
    { text: '(c)', x: 56, y: 180 },
    { text: 'Compare them.', x: 80, y: 180 },
  ];
  const buildParts = async (edits: EditorEdits, structured = true) =>
    buildWorksheet(await makeSourcePdf({ pages: [{ lines: parts }] }), { ruleSet: { ...ruleSet, splitPolicy: { structured, mcq: false } }, options, edits });
  const together = (lines: { text: string; page: number; y: number }[], first: string, second: string) => {
    const a = lines.find((l) => l.text === first)!;
    const b = lines.find((l) => l.text === second)!;
    return a.page === b.page && b.y - a.y === 20;
  };

  it('merges one boundary and keeps the others split', async () => {
    const { plan, worksheetPdf } = await buildParts({ questions: { d1: { subPartSplits: { 1: false } } } });
    const lines = await worksheetLines(worksheetPdf!);

    expect(plan.questions[0].subParts.map((s) => [s.label, s.split])).toEqual([
      ['(a)', false],
      ['(b)', false],
      ['(c)', true],
    ]);
    expect(together(lines, 'Define a stack.', 'Define a queue.')).toBe(true);
    expect(together(lines, 'Define a queue.', 'Compare them.')).toBe(false);
  });

  it('splits at one boundary the Split Policy left merged', async () => {
    const { worksheetPdf } = await buildParts({ questions: { d1: { subPartSplits: { 2: true } } } }, false);
    const lines = await worksheetLines(worksheetPdf!);

    expect(together(lines, 'Define a stack.', 'Define a queue.')).toBe(true);
    expect(together(lines, 'Define a queue.', 'Compare them.')).toBe(false);
  });

  it('changes only which Sub-parts share Working Space, never which Questions there are or what they hold', async () => {
    const withNext: FixtureLine[] = [...parts, { text: 'Question 2', x: 40, y: 220 }, { text: 'Sketch the graph.', x: 40, y: 236 }];
    const buildBoth = async (edits: EditorEdits) =>
      buildWorksheet(await makeSourcePdf({ pages: [{ lines: withNext }] }), { ruleSet, options, edits });
    const questionsOf = (plan: Plan) => plan.questions.map((q) => ({ id: q.id, label: q.labelText, regions: q.regions, subParts: q.subParts.map((s) => s.label) }));
    const found = await buildBoth({});

    for (const split of [false, true]) {
      const { plan, worksheetPdf } = await buildBoth({ questions: { d1: { subPartSplits: { 1: split, 2: split } } } });
      expect(questionsOf(plan)).toEqual(questionsOf(found.plan));
      expect(plan.questions[0].subParts.map((s) => s.split)).toEqual([false, split, split]);
      expect((await worksheetLines(worksheetPdf!)).map((l) => l.text)).toEqual(withNext.map((l) => l.text));
    }
  });

  it('puts the worksheet back as Margin found it once every boundary is set back', async () => {
    const { plan, worksheetPdf } = await buildParts({});
    let edits = editQuestion(plan, {}, 'd1', { subPartSplits: { 1: false } });
    edits = editQuestion(plan, edits, 'd1', { subPartSplits: { 2: false } });
    expect(edits).toEqual({ questions: { d1: { subPartSplits: { 1: false, 2: false } } } });

    edits = editQuestion(plan, edits, 'd1', { subPartSplits: { 1: true, 2: true } });
    const again = await buildParts(edits, true);

    expect(hasEdits(edits)).toBe(false);
    expect(await worksheetLines(again.worksheetPdf!)).toEqual(await worksheetLines(worksheetPdf!));
  });
});
