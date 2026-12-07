import { describe, expect, it } from 'vitest';
import { buildWorksheet, type EditorEdits, type Plan, type RuleSet } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf, type FixtureLine } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const options = { ...defaultOptions, keepFrontMatter: false };

const ruleSet = (change: Partial<RuleSet> = {}, label: Partial<RuleSet['questionLabel']> = {}): RuleSet => ({
  ...questionNRuleSet,
  splitPolicy: { structured: true, mcq: false },
  ...change,
  questionLabel: { ...questionNRuleSet.questionLabel, ...label },
});
const nDot = (subPartStyles: string[]) =>
  ruleSet({ subPartStyles }, { words: [], numberStyle: '1.', trailingPunctuation: [], allowLetterSuffix: false });
const qn = (subPartStyles: string[]) => ruleSet({ subPartStyles }, { words: ['Q'], trailingPunctuation: [':'] });

const plan = async (lines: FixtureLine[], rules: RuleSet, edits: EditorEdits = {}) =>
  (await buildWorksheet(await makeSourcePdf({ pages: [{ lines }] }), { ruleSet: rules, options, edits })).plan;
const labels = (q: { subParts: { label: string }[] }) => q.subParts.map((s) => s.label);

describe('Sub-parts', () => {
  it('finds "a." Sub-parts under a bare "N." label and splits the structured Question', async () => {
    const p = await plan(
      [
        { text: '1.', x: 40, y: 100 },
        { text: 'Using the table of values below, find:', x: 60, y: 100 },
        { text: 'a.', x: 56, y: 120 },
        { text: 'the expression as a sum of products.', x: 76, y: 120 },
        { text: 'b.', x: 56, y: 140 },
        { text: 'the simplest equivalent expression.', x: 76, y: 140 },
        { text: '2.', x: 40, y: 200 },
        { text: 'Repeat using only NOR gates.', x: 60, y: 200 },
      ],
      nDot(['(a)', 'a.']),
    );

    const [q1, q2] = p.questions;
    expect(q1.kind).toBe('structured');
    // Working Space goes at the one boundary, before b.
    expect(q1.subParts.map((s) => s.split)).toEqual([false, true]);
    expect(labels(q1)).toEqual(['a.', 'b.']);
    // The stem goes with the first Sub-part.
    expect(q1.subParts[0].regions).toEqual([{ page: 1, top: 89, bottom: 126.75 }]);
    expect(q1.subParts[1]).toMatchObject({ page: 1, top: 129, regions: [{ page: 1, top: 129, bottom: 146.75 }] });
    expect(q2).toMatchObject({ kind: 'plain', subParts: [] });
  });

  it('finds numeric "1." Sub-parts under a hanging-indent "QN:" label, and one on the label line', async () => {
    const p = await plan(
      [
        { text: 'Q1:', x: 40, y: 100 },
        { text: 'Let R(x, y) mean x is older than y. Write in symbols.', x: 76, y: 100 },
        { text: 'over the members of a club.', x: 76, y: 116 },
        { text: '1.', x: 92, y: 136 },
        { text: 'Somebody is older than everyone else.', x: 112, y: 136 },
        { text: '2.', x: 92, y: 156 },
        { text: 'Nobody is older than themselves.', x: 112, y: 156 },
        { text: 'Q2:', x: 40, y: 220 },
        { text: '1.', x: 76, y: 220 },
        { text: 'Express the statement using an existential quantifier.', x: 96, y: 220 },
        { text: '2.', x: 76, y: 240 },
        { text: 'Express its negation.', x: 96, y: 240 },
        { text: '3.', x: 76, y: 260 },
        { text: 'Simplify.', x: 96, y: 260 },
      ],
      qn(['(a)', '1.']),
    );

    expect(p.questions.map((q) => [q.number, q.kind, labels(q)])).toEqual([
      ['1', 'structured', ['1.', '2.']],
      ['2', 'structured', ['1.', '2.', '3.']],
    ]);
    // The same-line Sub-part starts its block at the Question's own top.
    expect(p.questions[1].subParts[0]).toMatchObject({ page: 1, top: 209, regions: [{ page: 1, top: 209, bottom: 226.75 }] });
  });

  it('counts only the outermost level when styles nest', async () => {
    const p = await plan(
      [
        { text: 'Q3:', x: 40, y: 100 },
        { text: 'Textbook exercises.', x: 76, y: 100 },
        { text: '21.', x: 60, y: 120 },
        { text: 'For each relation, decide whether it is:', x: 84, y: 120 },
        { text: 'a.', x: 84, y: 140 },
        { text: 'reflexive', x: 100, y: 140 },
        { text: 'b.', x: 84, y: 160 },
        { text: 'symmetric', x: 100, y: 160 },
        { text: 'c.', x: 84, y: 180 },
        { text: 'antisymmetric', x: 100, y: 180 },
        { text: 'd.', x: 84, y: 200 },
        { text: 'transitive', x: 100, y: 200 },
        { text: '22.', x: 60, y: 220 },
        { text: 'Repeat for the relations below:', x: 84, y: 220 },
        { text: 'a.', x: 84, y: 240 },
        { text: 'x divides y', x: 100, y: 240 },
        { text: 'b.', x: 84, y: 260 },
        { text: 'x equals y', x: 100, y: 260 },
      ],
      qn(['a.', '1.']),
    );

    expect(labels(p.questions[0])).toEqual(['21.', '22.']);
  });

  it('takes "(a)" Sub-parts over the "(i)" items nested inside them', async () => {
    const p = await plan(
      [
        { text: 'Question 1', x: 40, y: 100 },
        { text: '(a)', x: 40, y: 120 },
        { text: 'Simplify X = AB + BC.', x: 80, y: 120 },
        { text: '(i)', x: 80, y: 140 },
        { text: 'using algebra', x: 110, y: 140 },
        { text: '(ii)', x: 80, y: 160 },
        { text: 'using a Karnaugh map', x: 110, y: 160 },
        { text: '(b)', x: 40, y: 180 },
        { text: 'Simplify Y = (A + B)(A + C).', x: 80, y: 180 },
      ],
      ruleSet({ subPartStyles: ['(a)', '(i)'] }),
    );

    expect(labels(p.questions[0])).toEqual(['(a)', '(b)']);
  });

  it('ignores a numbered list indented inside a numbered Sub-part', async () => {
    const p = await plan(
      [
        { text: 'Q1:', x: 40, y: 100 },
        { text: '1.', x: 60, y: 120 },
        { text: 'Follow these steps:', x: 80, y: 120 },
        { text: '1.', x: 90, y: 140 },
        { text: 'sort the list', x: 110, y: 140 },
        { text: '2.', x: 90, y: 160 },
        { text: 'remove duplicates', x: 110, y: 160 },
        { text: '2.', x: 60, y: 180 },
        { text: 'State the running time.', x: 80, y: 180 },
      ],
      qn(['1.']),
    );

    expect(p.questions[0].subParts.map((s) => s.top)).toEqual([109, 169]);
  });

  describe('kinds and the Split Policy', () => {
    const source: FixtureLine[] = [
      { text: 'Question 1', x: 40, y: 100 },
      { text: '(a)', x: 56, y: 120 },
      { text: 'Which data structure is first-in, first-out?', x: 90, y: 120 },
      { text: 'A. Stack     B. Queue     C. Tree     D. Heap', x: 90, y: 140 },
      { text: '(b)', x: 56, y: 160 },
      { text: 'Which loop always runs at least once?', x: 90, y: 160 },
      { text: '(A) for', x: 90, y: 180 },
      { text: '(B) while', x: 90, y: 200 },
      { text: '(C) do-while', x: 90, y: 220 },
      { text: 'Question 2', x: 40, y: 260 },
      { text: 'Which of these sorts is stable?', x: 40, y: 280 },
      { text: 'A. Quick sort', x: 56, y: 300 },
      { text: 'B. Merge sort', x: 56, y: 320 },
      { text: 'Question 3', x: 40, y: 360 },
      { text: '(a)', x: 56, y: 380 },
      { text: 'Define a stack.', x: 90, y: 380 },
      { text: '(b)', x: 56, y: 400 },
      { text: 'Define a queue.', x: 90, y: 400 },
    ];
    // Each Question's kind and whether it is split at its Sub-parts.
    const kinds = (p: Plan) => p.questions.map((q) => [q.kind, q.subParts.some((s) => s.split)]);

    it('tells MCQ-style, plain and structured Questions apart, never splitting at options', async () => {
      const p = await plan(source, ruleSet({ subPartStyles: ['(a)'], splitPolicy: { structured: true, mcq: true } }));

      expect(kinds(p)).toEqual([
        ['mcq', true],
        ['plain', false],
        ['structured', true],
      ]);
      expect(labels(p.questions[0])).toEqual(['(a)', '(b)']);
      expect(p.questions[1].subParts).toEqual([]);
    });

    it('splits each kind only as the Split Policy says', async () => {
      const p = await plan(source, ruleSet({ subPartStyles: ['(a)'], splitPolicy: { structured: false, mcq: false } }));

      expect(kinds(p)).toEqual([
        ['mcq', false],
        ['plain', false],
        ['structured', false],
      ]);
    });

    it('splits a Question or not as the student chose in the editor, but never splits a plain one', async () => {
      const rules = ruleSet({ subPartStyles: ['(a)'], splitPolicy: { structured: true, mcq: false } });
      const ids = (await plan(source, rules)).questions.map((q) => q.id);
      const p = await plan(source, rules, {
        questions: { [ids[0]]: { subPartSplits: { 1: true } }, [ids[1]]: { subPartSplits: { 1: true } }, [ids[2]]: { subPartSplits: { 1: false } } },
      });

      expect(kinds(p)).toEqual([
        ['mcq', true],
        ['plain', false],
        ['structured', false],
      ]);
    });
  });

  describe('content after the last Sub-part', () => {
    const source: FixtureLine[] = [
      { text: '1.', x: 40, y: 100 },
      { text: 'For the function F given by the truth table below:', x: 60, y: 100 },
      { text: 'a.', x: 56, y: 120 },
      { text: 'write F as a sum of minterms.', x: 76, y: 120 },
      { text: 'b.', x: 56, y: 140 },
      { text: 'draw a circuit for F.', x: 76, y: 140 },
      { text: 'A B F', x: 100, y: 170 },
      { text: '0 0 1', x: 100, y: 186 },
      { text: '1. 1 0', x: 100, y: 202 },
      { text: '2.', x: 40, y: 260 },
      { text: 'Repeat with NOR gates.', x: 60, y: 260 },
    ];

    it('stays with the last Sub-part, and table rows are not Sub-parts or Questions', async () => {
      const p = await plan(source, nDot(['a.', '1.']));

      expect(p.questions.map((q) => q.number)).toEqual(['1', '2']);
      expect(labels(p.questions[0])).toEqual(['a.', 'b.']);
      expect(p.questions[0].subParts[1].regions).toEqual([{ page: 1, top: 129, bottom: 208.75 }]);
    });

    it('gets Working Space after each Sub-part block on the Worksheet', async () => {
      const { worksheetPdf } = await buildWorksheet(await makeSourcePdf({ pages: [{ lines: source }] }), { ruleSet: nDot(['a.']), options, edits: {} });
      const pages = await readVisibleText(worksheetPdf!);
      const items = pages.flatMap((p) => p.items.map((i) => ({ ...i, page: p.pageNumber })));
      const at = (text: string) => items.find((i) => i.text === text)!;

      expect(items.map((i) => i.text)).toEqual(source.map((l) => l.text));
      // Half a page of Working Space follows each block, so no two blocks share a page here.
      expect([at('a.'), at('b.'), at('A B F'), at('2.')].map((i) => i.page)).toEqual([1, 2, 2, 3]);
      expect(at('b.').y).toBe(at('A B F').y - 30);
    });
  });
});
