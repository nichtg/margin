import { describe, expect, it } from 'vitest';
import { buildWorksheet, type NearMiss, type Plan, type RuleSet } from '../../src/engine';
import { applyNearMissFix, batchFinding, dragBand, fixResult, manualFromAuto, nearMissBoxes, nearMissReport, previewOverlays, readout, type AddedFix, type NearMissReport } from '../../src/ui/ruleSets/preview';
import type { BuildWorksheet } from '../../src/workspace';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const plan: Plan = {
  status: 'ok',
  pageCount: 2,
  ignoreZones: {
    mode: 'auto',
    zones: [
      { edge: 'top', depth: 80, pages: [2] },
      { edge: 'bottom', depth: 40, pages: [1, 2] },
    ],
  },
  frontMatter: null,
  endMarker: { text: 'END OF PAPER', page: 2, top: 300 },
  questions: [
    { id: 'd1', number: '1', labelText: 'Question 1', regions: [{ page: 1, top: 100, bottom: 500 }], kind: 'plain', subParts: [], discarded: false },
    {
      id: 'd2',
      number: '2',
      labelText: 'Question 2',
      regions: [
        { page: 1, top: 500, bottom: 760 },
        { page: 2, top: 80, bottom: 300 },
      ],
      kind: 'plain', subParts: [], discarded: false,
    },
  ],
  detected: [],
  rejectedCandidates: [],
  nearMisses: [],
  warnings: [],
};

describe('Rule Set preview', () => {
  it('lays each page out as Ignore Zone shading, Questions with their Working Space count where they end, and the End Marker, as fractions of page height', () => {
    expect(previewOverlays(plan, [800, 800])).toEqual([
      [
        { kind: 'ignore', top: 0.95, bottom: 1 },
        { kind: 'question', top: 0.125, bottom: 0.625, label: 'Question 1', workingSpaces: '1 working space' },
        { kind: 'question', top: 0.625, bottom: 0.95, label: 'Question 2', workingSpaces: null },
      ],
      [
        { kind: 'ignore', top: 0, bottom: 0.1 },
        { kind: 'ignore', top: 0.95, bottom: 1 },
        { kind: 'question', top: 0.1, bottom: 0.375, label: 'Question 2 (cont.)', workingSpaces: '1 working space' },
        { kind: 'end', top: 0.375, bottom: 0.375, label: 'End marker: END OF PAPER' },
      ],
    ]);
  });

  it('starts Manual bands where Auto found its zones', () => {
    expect(manualFromAuto(plan, [800, 800])).toEqual({ mode: 'manual', top: 0.1, bottom: 0.05 });
    expect(manualFromAuto(null, [])).toEqual({ mode: 'manual', top: 0, bottom: 0 });
  });

  it('drags a band edge to the pointer, keeping it on its own side and clear of the other band', () => {
    const zones = { mode: 'manual' as const, top: 0.1, bottom: 0.1 };

    expect(dragBand(zones, 'top', 0.2)).toEqual({ mode: 'manual', top: 0.2, bottom: 0.1 });
    expect(dragBand(zones, 'bottom', 0.75)).toEqual({ mode: 'manual', top: 0.1, bottom: 0.25 });
    expect(dragBand(zones, 'top', -0.3)).toEqual({ mode: 'manual', top: 0, bottom: 0.1 });
    expect(dragBand(zones, 'top', 0.95)).toEqual({ mode: 'manual', top: 0.8, bottom: 0.1 });
    expect(dragBand(zones, 'bottom', 0.05)).toEqual({ mode: 'manual', top: 0.1, bottom: 0.8 });
  });

  it('marks each Sub-part of a split Question as the Question Editor does, telling apart one that shares the Working Space before it', () => {
    const split: Plan = {
      ...plan,
      ignoreZones: { mode: 'auto', zones: [] },
      endMarker: null,
      questions: [
        {
          ...plan.questions[0],
          kind: 'structured',
          subParts: [
            { label: '(a)', page: 1, top: 200, regions: [{ page: 1, top: 100, bottom: 300 }], split: false },
            { label: '(b)', page: 1, top: 300, regions: [{ page: 1, top: 300, bottom: 400 }], split: false },
            { label: '(c)', page: 1, top: 400, regions: [{ page: 1, top: 400, bottom: 500 }], split: true },
          ],
        },
      ],
    };
    expect(previewOverlays(split, [800])).toEqual([
      [
        { kind: 'question', top: 0.125, bottom: 0.625, label: 'Question 1', workingSpaces: '2 working spaces' },
        { kind: 'sub-part', top: 0.125, bottom: 0.375, label: '(a)', merged: false },
        { kind: 'sub-part', top: 0.375, bottom: 0.5, label: '(b)', merged: true },
        { kind: 'sub-part', top: 0.5, bottom: 0.625, label: '(c)', merged: false },
      ],
    ]);
  });

  it('counts on each Question the Working Spaces the Split Policy gives it', () => {
    const structured = (split: boolean): Plan => ({
      ...plan,
      ignoreZones: { mode: 'auto', zones: [] },
      endMarker: null,
      questions: [
        {
          ...plan.questions[0],
          kind: 'structured',
          subParts: ['(a)', '(b)', '(c)'].map((label, i) => ({ label, page: 1, top: 100 + i * 100, regions: [{ page: 1, top: 100 + i * 100, bottom: 200 + i * 100 }], split })),
        },
      ],
    });
    const count = (p: Plan) => previewOverlays(p, [800])[0].find((b) => b.kind === 'question')?.workingSpaces;
    expect(count(structured(true))).toBe('3 working spaces');
    expect(count(structured(false))).toBe('1 working space');
  });

  it('reads out what the rules find', () => {
    const withParts = (...counts: number[]): Plan => ({
      ...plan,
      questions: counts.map((n, i) => ({
        ...plan.questions[0],
        number: String(i + 1),
        subParts: Array.from({ length: n }, (_, j) => ({ label: `(${'abc'[j]})`, page: 1, top: 0, regions: [], split: j > 0 })),
      })),
    });
    expect(readout(withParts(2, 0, 3, 2, 0))).toBe('Finds 5 questions · 7 sub-parts');
    expect(readout(withParts(1))).toBe('Finds 1 question · 1 sub-part');
    expect(readout(withParts(0, 0))).toBe('Finds 2 questions');
    expect(readout({ ...plan, status: 'no-questions', questions: [] })).toBe('No questions found');
    expect(readout({ ...plan, status: 'unreadable', questions: [] })).toBe('No questions found');
  });
});

describe('Rule Set preview: near-misses', () => {
  const paper = (pages: string[][]) =>
    makeSourcePdf({ pages: pages.map((texts) => ({ lines: texts.map((text, i) => ({ text, x: 72, y: 80 + i * 60 })) })) });
  const planFor = async (pages: string[][], ruleSet: RuleSet = questionNRuleSet) =>
    (await buildWorksheet(await paper(pages), { ruleSet, options: defaultOptions, edits: {} })).plan;
  const withPattern = (advancedPattern: string): RuleSet => ({ ...questionNRuleSet, questionLabel: { ...questionNRuleSet.questionLabel, advancedPattern } });

  it('groups near-misses by the fix that would accept them, in page order, one sentence each', async () => {
    const plan = await planFor([
      ['Question 3) Prove it.'],
      ['Qn 1. Define a set.', 'Qn 2. Then another.', 'Qn 4. Then more.'],
      ['Question 5* Bonus.', 'Qn 6. Last.'],
    ]);

    const report = nearMissReport(plan, questionNRuleSet);

    expect(report).toMatchObject({ kind: 'fixable', headline: 'No questions found.' });
    expect(report.kind === 'fixable' && report.groups.map((g) => [g.sentence, g.form, g.fix])).toEqual([
      ['Margin saw “Question 3)” on page 1.', 'Question N)', { symbol: ')' }],
      ['Margin saw “Qn 1.” and 3 more like it on pages 2 and 3.', 'Qn N.', { word: 'Qn', symbol: '.' }],
      ['Margin saw “Question 5*” on page 3.', 'Question N*', { symbol: '*' }],
    ]);
  });

  it('heads the list with what was found when some questions were found', async () => {
    const plan = await planFor([['Question 1', 'Question 2', 'Question 3)', 'Question 4) More.']]);

    const report = nearMissReport(plan, questionNRuleSet);

    expect(report).toMatchObject({ kind: 'fixable', headline: 'Finds 2 questions.' });
    expect(report.kind === 'fixable' && report.groups.map((g) => g.sentence)).toEqual(['Margin saw “Question 3)” and 1 more like it on page 1.']);
  });

  it('shows nothing when every question was found and nothing was nearly matched', async () => {
    const plan = await planFor([['Question 1', 'Question 2']]);

    expect(nearMissReport(plan, questionNRuleSet)).toEqual({ kind: 'none' });
  });

  it('says nothing is fixable when no label word or symbol would find a question', async () => {
    const plan = await planFor([['1) Define a set.', '2) Prove it.']]);

    expect(nearMissReport(plan, questionNRuleSet)).toEqual({ kind: 'nothing-fixable' });
  });

  it('with an advanced pattern, names the first thing Margin saw that the pattern doesn’t match', async () => {
    const ruleSet = withPattern('Ex (\\d+)');
    const plan = await planFor([['Intro text.'], ['Qn 1. Define a set.', 'Qn 2. More.']], ruleSet);

    const report = nearMissReport(plan, ruleSet);

    expect(report).toMatchObject({ kind: 'pattern', sentence: 'Margin saw “Qn 1.” on page 2, but your pattern doesn’t match it.' });
  });

  it('with an advanced pattern and nothing seen, still offers to edit the pattern', async () => {
    const ruleSet = withPattern('Ex (\\d+)');
    const plan = await planFor([['Intro text.']], ruleSet);

    expect(nearMissReport(plan, ruleSet)).toEqual({ kind: 'pattern', sentence: null, nearMiss: null });
  });

  it('places a highlight over every listed near-miss, as fractions of the page, keyed to its line', () => {
    const miss = (page: number, top: number, fix: NearMiss['fix']): NearMiss => ({
      labelText: 'Qn 1.', word: 'Qn', number: '1', symbol: '.', lineText: 'Qn 1. Define', page, top, bottom: top + 20, left: 60, right: 120, fix,
    });
    const nearMisses = [miss(1, 100, { word: 'Qn', symbol: '.' }), miss(2, 200, { symbol: '*' }), miss(2, 400, { word: 'Qn', symbol: '.' })];
    const report = nearMissReport({ ...plan, status: 'no-questions', questions: [], nearMisses }, questionNRuleSet);

    expect(nearMissBoxes(report, [{ width: 600, height: 800 }, { width: 600, height: 800 }])).toEqual([
      [{ group: 0, top: 0.125, bottom: 0.15, left: 0.1, right: 0.2 }],
      [
        { group: 1, top: 0.25, bottom: 0.275, left: 0.1, right: 0.2 },
        { group: 0, top: 0.5, bottom: 0.525, left: 0.1, right: 0.2 },
      ],
    ]);
  });
});

describe('Rule Set preview: one-tap fixes', () => {
  const paper = (pages: string[][]) =>
    makeSourcePdf({ pages: pages.map((texts) => ({ lines: texts.map((text, i) => ({ text, x: 72, y: 80 + i * 60 })) })) });
  const build: BuildWorksheet = (bytes, request) => buildWorksheet(bytes, request);
  const planFor = async (bytes: Uint8Array, ruleSet: RuleSet) => (await build(bytes, { ruleSet, options: defaultOptions, edits: {} })).plan;
  const groupsOf = (report: NearMissReport) => (report.kind === 'fixable' ? report.groups : []);
  const fixFor = async (pages: string[][]) => {
    const bytes = await paper(pages);
    const [group] = groupsOf(nearMissReport(await planFor(bytes, questionNRuleSet), questionNRuleSet));
    const fixed = applyNearMissFix(questionNRuleSet, group);
    return { group, fixed, found: (await planFor(bytes, fixed)).questions.map((q) => q.labelText) };
  };

  it('adds a missing label word, allowing its symbol too, and then finds those questions', async () => {
    const { group, fixed, found } = await fixFor([['Qn 1. Define a set.', 'Qn 2. Prove it.']]);

    expect(group.button).toBe('Add “Qn N.” as a label');
    expect(fixed.questionLabel).toMatchObject({ words: ['Question', 'Qn'], trailingPunctuation: ['', '.'] });
    expect(found).toEqual(['Qn 1.', 'Qn 2.']);
  });

  it('allows a missing preset symbol after the number', async () => {
    const { group, fixed, found } = await fixFor([['Question 1) Define a set.', 'Question 2) Prove it.']]);

    expect(group.button).toBe('Add “Question N)” as a label');
    expect(fixed.questionLabel).toMatchObject({ words: ['Question'], trailingPunctuation: ['', ')'] });
    expect(found).toEqual(['Question 1)', 'Question 2)']);
  });

  it('adds a symbol that isn’t a preset as a custom symbol', async () => {
    const { group, fixed, found } = await fixFor([['Question 1* Define a set.', 'Question 2* Prove it.']]);

    expect(group.button).toBe('Add “Question N*” as a label');
    expect(fixed.questionLabel.trailingPunctuation).toEqual(['', '*']);
    expect(found).toEqual(['Question 1*', 'Question 2*']);
  });

  it('writes a label word usually set without a space with one in its button', async () => {
    const { group, found } = await fixFor([['Q1. Define a set.', 'Q2. Prove it.']]);

    expect(group.button).toBe('Add “Q N.” as a label');
    expect(found).toEqual(['Q1.', 'Q2.']);
  });

  it('marks fixed lines “Added …” among the open ones in page order, with the result and Undo on the latest only', async () => {
    const plan = await planFor(await paper([['Question 1) Define a set.'], ['Qn 2. Prove it.'], ['Question 3* More.']]), questionNRuleSet);
    const fixes: AddedFix[] = [
      { form: 'Question N)', page: 1, undo: false },
      { form: 'Qn N.', page: 2, undo: true },
    ];
    const ruleSet = applyNearMissFix(applyNearMissFix(questionNRuleSet, { fix: { symbol: ')' } }), { fix: { word: 'Qn', symbol: '.' } });

    const report = nearMissReport(plan, ruleSet, fixes);

    expect(report.kind === 'fixable' && report.lines).toEqual([
      { kind: 'added', sentence: 'Added “Question N)” as a label.', undo: false },
      { kind: 'added', sentence: 'Added “Qn N.” as a label.', undo: true },
      { kind: 'miss', group: 0 },
    ]);
    expect(groupsOf(report).map((g) => g.form)).toEqual(['Question N*']);
  });

  it('hides the headline while a result line shows, and keeps a list of only fixed lines', async () => {
    const plan = await planFor(await paper([['Question 1', 'Question 2', 'Question 3) More.', 'Question 4*']]), questionNRuleSet);

    expect(nearMissReport(plan, questionNRuleSet, [{ form: 'Question N)', page: 1, undo: true }])).toMatchObject({ kind: 'fixable', headline: null });
    expect(nearMissReport(plan, questionNRuleSet, [{ form: 'Question N)', page: 1, undo: false }])).toMatchObject({ kind: 'fixable', headline: 'Finds 2 questions.' });
    const allFixed = await planFor(await paper([['Question 1', 'Question 2']]), questionNRuleSet);
    expect(nearMissReport(allFixed, questionNRuleSet, [{ form: 'Question N)', page: 1, undo: true }])).toEqual({
      kind: 'fixable',
      headline: null,
      groups: [],
      lines: [{ kind: 'added', sentence: 'Added “Question N)” as a label.', undo: true }],
    });
  });

  it('says what the shown paper and the batch find after a fix', () => {
    expect(fixResult(4, { finding: 4, total: 5 })).toBe('Now finds 4 questions · 4 of 5 papers in your batch');
    expect(fixResult(1, { finding: 1, total: 1 })).toBe('Now finds 1 question · 1 of 1 paper in your batch');
    expect(fixResult(3, null)).toBe('Now finds 3 questions');
  });

  it('counts the batch papers that find questions with the fixed rule set', async () => {
    const source = async (name: string, pages: string[][]) => new File([(await paper(pages)).slice()], name, { type: 'application/pdf' });
    const papers = [
      { source: await source('tut1.pdf', [['Qn 1. Define.', 'Qn 2. Prove.']]) },
      { source: await source('tut2.pdf', [['Question 1', 'Question 2']]) },
      { source: await source('notes.pdf', [['1) Define.', '2) Prove.']]) },
    ];
    const fixed = applyNearMissFix(questionNRuleSet, { fix: { word: 'Qn', symbol: '.' } });

    expect(await batchFinding(papers, questionNRuleSet, build)).toEqual({ finding: 1, total: 3 });
    expect(await batchFinding(papers, fixed, build)).toEqual({ finding: 2, total: 3 });
  });
});
