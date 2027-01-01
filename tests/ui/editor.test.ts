import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { Plan, PlannedQuestion, RejectedCandidate, RejectedReason } from '../../src/engine';
import { editorOverlays, edgeSidesWhileMoving, markEdge, markPoint, markTarget, nudge, pageRange, positionText, questionEdges, questionWarnings, removedNotice, statusLine, zoomByKey, zoomStep } from '../../src/ui/editor/editor';
import { moveBoundary } from '../../src/engine/boundaries';
import QuestionPanel from '../../src/ui/editor/QuestionPanel.svelte';
import PageCanvas from '../../src/ui/workspace/PageCanvas.svelte';
import PaperPanel from '../../src/ui/workspace/PaperPanel.svelte';
import { NO_WORKSHEET_YET, type Row } from '../../src/workspace';
import { createRawSnippet } from 'svelte';

const question = (number: string, change: Partial<PlannedQuestion> = {}): PlannedQuestion => ({
  id: `d${number}`,
  number,
  labelText: `Question ${number}`,
  regions: [{ page: 1, top: 100, bottom: 200 }],
  kind: 'plain',
  subParts: [],
  discarded: false,
  ...change,
});

const planWith = (questions: PlannedQuestion[], change: Partial<Plan> = {}): Plan => ({
  status: 'ok',
  pageCount: 3,
  ignoreZones: { mode: 'auto', zones: [] },
  frontMatter: null,
  endMarker: null,
  questions,
  detected: questions,
  rejectedCandidates: [],
  nearMisses: [],
  warnings: [],
  ...change,
});

const visibleText = (html: string) =>
  html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const twoParts = {
  kind: 'structured' as const,
  subParts: [
    { label: '(a)', page: 1, top: 100, regions: [{ page: 1, top: 100, bottom: 150 }], split: false },
    { label: '(b)', page: 1, top: 150, regions: [{ page: 1, top: 150, bottom: 200 }], split: true },
  ],
};

describe('the editor’s page view', () => {
  it('draws each question by its id, its sub-parts when split at any of them, a question that is not one as a strip where it starts, and skipped label matches, as fractions of page height', () => {
    const plan = planWith(
      [
        question('1', {
          kind: 'structured',
          regions: [{ page: 1, top: 100, bottom: 500 }],
          subParts: [
            { label: '(a)', page: 1, top: 100, regions: [{ page: 1, top: 100, bottom: 300 }], split: false },
            { label: '(b)', page: 1, top: 300, regions: [{ page: 1, top: 300, bottom: 400 }], split: true },
            { label: '(c)', page: 1, top: 400, regions: [{ page: 1, top: 400, bottom: 500 }], split: false },
          ],
        }),
        question('2', {
          kind: 'structured',
          regions: [
            { page: 1, top: 500, bottom: 800 },
            { page: 2, top: 0, bottom: 200 },
          ],
          subParts: [
            { label: '(a)', page: 1, top: 520, regions: [{ page: 1, top: 520, bottom: 700 }], split: false },
            { label: '(b)', page: 1, top: 700, regions: [{ page: 1, top: 700, bottom: 800 }, { page: 2, top: 0, bottom: 200 }], split: false },
          ],
        }),
        question('3', { discarded: true, regions: [{ page: 2, top: 200, bottom: 400 }, { page: 3, top: 0, bottom: 100 }] }),
      ],
      {
        rejectedCandidates: [
          { number: '9', labelText: 'Question 9', lineText: 'Question 9 of last week', page: 2, top: 300, reason: 'out-of-sequence' },
        ],
      },
    );

    expect(editorOverlays(plan, [1000, 800, 1000])).toEqual([
      [
        { kind: 'question', id: 'd1', top: 0.1, bottom: 0.5, label: 'Question 1', first: true, discarded: false },
        { kind: 'sub-part', id: 'd1', top: 0.1, bottom: 0.3, label: '(a)', merged: false },
        { kind: 'sub-part', id: 'd1', top: 0.3, bottom: 0.4, label: '(b)', merged: false },
        { kind: 'sub-part', id: 'd1', top: 0.4, bottom: 0.5, label: '(c)', merged: true },
        { kind: 'question', id: 'd2', top: 0.5, bottom: 0.8, label: 'Question 2', first: true, discarded: false },
      ],
      [
        { kind: 'question', id: 'd2', top: 0, bottom: 0.25, label: 'Question 2 (cont.)', first: false, discarded: false },
        { kind: 'question', id: 'd3', top: 0.25, bottom: 0.25, label: 'Question 3', first: true, discarded: true },
        { kind: 'rejected', top: 0.375, bottom: 0.375, label: '“Question 9 of last week”: out of sequence', candidate: plan.rejectedCandidates[0] },
      ],
      [],
    ]);
  });

  it('marks the content after the last question as left out of the worksheet', () => {
    const bands = [{ top: 50, bottom: 950 }, { top: 40, bottom: 760 }, { top: 50, bottom: 950 }];
    const printed = [[{ top: 100, bottom: 590 }, { top: 700, bottom: 720 }], [{ top: 100, bottom: 120 }], []];
    const layout = { pageSize: [600, 1000] as [number, number], printed, bands };
    const plan = planWith([question('1', { regions: [{ page: 1, top: 100, bottom: 600 }] })], { layout });

    const leftOut = editorOverlays(plan, [1000, 800, 1000]).map((boxes) => boxes.filter((box) => box.kind === 'left-out'));

    const label = 'Left out of the worksheet';
    expect(leftOut).toEqual([[{ kind: 'left-out', top: 0.6, bottom: 0.95, label }], [{ kind: 'left-out', top: 0.05, bottom: 0.95, label }], []]);
    const blankAfter = { ...layout, printed: [[{ top: 100, bottom: 590 }], [], []] };
    expect(editorOverlays({ ...plan, layout: blankAfter }, [1000, 800, 1000]).flat().filter((box) => box.kind === 'left-out')).toEqual([]);
  });

  it('offers to make a skipped match a question, unless it sits in an ignore zone or already starts one', () => {
    const skipped = (number: string, top: number, reason: RejectedReason): RejectedCandidate => ({ number, labelText: `Question ${number}`, lineText: `Question ${number}`, page: 1, top, reason });
    const plan = planWith([question('1'), question('7', { id: 'e1', regions: [{ page: 1, top: 300, bottom: 400 }] })], {
      rejectedCandidates: [skipped('4', 20, 'in-ignore-zone'), skipped('5', 150, 'not-at-line-start'), skipped('7', 300, 'out-of-sequence')],
    });

    const rejected = editorOverlays(plan, [1000])[0].filter((box) => box.kind === 'rejected');

    expect(rejected.map((box) => [box.label, box.candidate?.number ?? null])).toEqual([
      ['“Question 4”: inside an ignore zone', null],
      ['“Question 5”: not at the start of a line', '5'],
    ]);
  });

  it('names a question’s pages as one page or a range', () => {
    expect(pageRange(question('1'))).toBe('Page 1');
    const across = question('2', { regions: [{ page: 2, top: 500, bottom: 800 }, { page: 3, top: 0, bottom: 100 }] });
    expect(pageRange(across)).toBe('Pages 2–3');
  });

  it('gives a question only the warnings about its own pages', () => {
    const plan = planWith([question('1'), question('2', { regions: [{ page: 2, top: 0, bottom: 100 }] })], {
      warnings: [
        { kind: 'two-column', pages: [2, 3], message: 'Pages 2 and 3 look like two columns.' },
        { kind: 'two-column', pages: [3], message: 'Page 3 looks like two columns.' },
      ],
    });

    expect(questionWarnings(plan, plan.questions[0])).toEqual([]);
    expect(questionWarnings(plan, plan.questions[1])).toEqual(['Pages 2 and 3 look like two columns.']);
  });

  it('has a status line that follows the page in view, or the selected question', () => {
    const plan = planWith([question('1'), question('2', { regions: [{ page: 2, top: 0, bottom: 100 }] }), question('3', { discarded: true })]);

    expect(statusLine(plan, null, 2, 5)).toBe('Page 2 of 5 · 2 questions');
    expect(statusLine(plan, plan.questions[1], 1, 5)).toBe('Question 2 · page 2 · 2 questions');
    const across = question('4', { regions: [{ page: 2, top: 0, bottom: 800 }, { page: 3, top: 0, bottom: 100 }] });
    expect(statusLine(planWith([across]), across, 1, 3)).toBe('Question 4 · pages 2–3 · 1 question');
  });

  it('zooms in steps of 10%, between 50% and 200%', () => {
    expect(zoomStep(100, 1)).toBe(110);
    expect(zoomStep(100, -1)).toBe(90);
    expect(zoomStep(200, 1)).toBe(200);
    expect(zoomStep(50, -1)).toBe(50);
  });

  it('zooms with "+", "=" (the same key without Shift) and "-", and leaves every other key alone', () => {
    expect(zoomByKey('+', 100)).toBe(110);
    expect(zoomByKey('=', 100)).toBe(110);
    expect(zoomByKey('-', 100)).toBe(90);
    expect(zoomByKey('m', 100)).toBeNull();
  });
});

describe('moving and splitting on the page', () => {
  const heights = [800, 600];

  it('names both sides of each edge, the selected Question\'s side marked as its own', () => {
    const q = question('2', { regions: [{ page: 1, top: 500, bottom: 790 }, { page: 2, top: 40, bottom: 120 }] });
    const plan = planWith([question('1'), q, question('3', { regions: [{ page: 2, top: 120, bottom: 300 }] })]);

    expect(questionEdges(plan, q)).toEqual([
      {
        edge: 'start',
        at: { page: 1, top: 500 },
        sides: [
          { text: 'Question 1 ends', mine: false },
          { text: 'Question 2 starts', mine: true },
        ],
        label: 'Start of Question 2, end of Question 1',
      },
      {
        edge: 'end',
        at: { page: 2, top: 120 },
        sides: [
          { text: 'Question 2 ends', mine: true },
          { text: 'Question 3 starts', mine: false },
        ],
        label: 'End of Question 2, start of Question 3',
      },
    ]);
  });

  it('names only the sides that exist: nothing ends above the first Question, nothing starts below the last', () => {
    const only = question('1', { labelText: 'Q1' });
    const [start, end] = questionEdges(planWith([only]), only);

    expect([start.sides, start.label]).toEqual([[{ text: 'Q1 starts', mine: true }], 'Start of Q1']);
    expect([end.sides, end.label]).toEqual([[{ text: 'Q1 ends', mine: true }], 'End of Q1']);
  });

  describe('dragging an end past the Question below joins it', () => {
    const stacked = (count: number, change: Record<number, Partial<PlannedQuestion>> = {}) =>
      Array.from({ length: count }, (_, k) => question(String(k + 1), { labelText: `Q${k + 1}`, regions: [{ page: 1, top: 100 * (k + 1), bottom: 100 * (k + 2) }], ...change[k] }));

    it('puts the end of a Question after the "Not a question"s that run on from it, beside the next Question kept', () => {
      const questions = stacked(3, { 1: { discarded: true } });
      const plan = planWith(questions);
      const [, end] = questionEdges(plan, questions[0]);
      const [start] = questionEdges(plan, questions[2]);

      expect(end).toMatchObject({ at: { page: 1, top: 300 }, sides: [{ text: 'Q1 ends', mine: true }, { text: 'Q3 starts', mine: false }], label: 'End of Q1, start of Q3' });
      expect(start).toMatchObject({ sides: [{ text: 'Q1 ends', mine: false }, { text: 'Q3 starts', mine: true }], label: 'Start of Q3, end of Q1' });
    });

    it('says on the chip which Questions letting go would remove', () => {
      const questions = stacked(3);
      const plan = planWith(questions);
      const removes = (top: number) => edgeSidesWhileMoving(plan, {}, questions[0], { edge: 'end', at: { page: 1, top } });

      expect(removes(250)).toBeNull();
      expect(removes(350)).toEqual([{ text: 'Q1 ends', mine: true }, { text: 'Removes Q2', mine: false }]);
      expect(removes(450)).toEqual([{ text: 'Q1 ends', mine: true }, { text: 'Removes Q2 and Q3', mine: false }]);
      expect(edgeSidesWhileMoving(plan, {}, questions[2], { edge: 'start', at: { page: 1, top: 50 } })).toBeNull();
    });

    it('names the Questions a join removed, leaving out one already not a question', () => {
      const questions = stacked(4, { 3: { discarded: true } });
      const plan = planWith(questions);
      const joined = (top: number) => removedNotice(plan, moveBoundary(plan, {}, { id: 'd1', edge: 'end', to: { page: 1, top } }));

      expect(joined(250)).toBeNull();
      expect(joined(350)).toBe('Removed Q2 as a question.');
      expect(joined(550)).toBe('Removed Q2 and Q3 as questions.');
      expect(removedNotice(planWith(stacked(4)), moveBoundary(planWith(stacked(4)), {}, { id: 'd1', edge: 'end', to: { page: 1, top: 550 } }))).toBe(
        'Removed Q2, Q3 and Q4 as questions.',
      );
    });
  });

  it('nudges a position up or down, across a page break, and never off the paper', () => {
    expect(nudge({ page: 1, top: 500 }, 8, heights)).toEqual({ page: 1, top: 508 });
    expect(nudge({ page: 1, top: 796 }, 8, heights)).toEqual({ page: 2, top: 4 });
    expect(nudge({ page: 2, top: 4 }, -8, heights)).toEqual({ page: 1, top: 796 });
    expect(nudge({ page: 1, top: 4 }, -8, heights)).toEqual({ page: 1, top: 0 });
    expect(nudge({ page: 2, top: 596 }, 8, heights)).toEqual({ page: 2, top: 600 });
  });

  it('says where a position is in words', () => {
    expect(positionText({ page: 2, top: 150 }, heights)).toBe('Page 2, 25% down');
  });
});

describe('marking questions by hand on the page', () => {
  const heights = [800, 600];
  const marked = question('1', { id: 'e1', byHand: true, regions: [{ page: 1, top: 100, bottom: 400 }] });

  it('starts the mark line near the top of the paper, or where the last question ends', () => {
    expect(markPoint(planWith([], { status: 'unreadable' }), heights)).toEqual({ page: 1, top: 80 });
    expect(markPoint(planWith([marked], { status: 'unreadable' }), heights)).toEqual({ page: 1, top: 400 });
  });

  it('marks a sub-part inside the selected question marked by hand, and a question anywhere else', () => {
    const plan = planWith([marked, question('2', { id: 'e2', byHand: true, regions: [{ page: 1, top: 400, bottom: 700 }] })], { status: 'unreadable' });

    expect(markTarget(plan, 'e1', { page: 1, top: 200 })).toBe('sub-part');
    expect(markTarget(plan, 'e1', { page: 1, top: 500 })).toBe('question');
    expect(markTarget(plan, null, { page: 1, top: 200 })).toBe('question');
    expect(markTarget(planWith([question('3')]), 'd3', { page: 1, top: 150 })).toBe('question');
  });

  describe('names on the mark line what a click would make, like the edges Move drags', () => {
    const layout = { pageSize: [600, 800], printed: [[]], bands: [{ top: 0, bottom: 800 }] } as unknown as Plan['layout'];
    const handMarked = { status: 'unreadable' as const, layout, detected: [] };
    const byHand = (n: number, top: number, end: { page: number; top: number }) => ({
      id: `e${n}`,
      start: { page: 1, top },
      end,
      byHand: true as const,
    });
    const sides = (...pairs: [string, boolean][]) => pairs.map(([text, mine]) => ({ text, mine }));

    it('starts the first Question above every other, with nothing to end', () => {
      const edits = { added: [byHand(1, 400, { page: 1, top: 800 })] };
      const plan = planWith([question('1', { id: 'e1', byHand: true, regions: [{ page: 1, top: 400, bottom: 800 }] })], handMarked);

      expect(markEdge(plan, edits, null, { page: 1, top: 100 })).toEqual(sides(['Question 1 starts', true]));
      expect(markEdge(planWith([], handMarked), {}, null, { page: 1, top: 100 })).toEqual(sides(['Question 1 starts', true]));
    });

    it('ends the Question it cuts and starts the next, by the numbers hand marks will get', () => {
      const edits = { added: [byHand(1, 100, { page: 1, top: 800 })] };
      const plan = planWith([question('1', { id: 'e1', byHand: true, regions: [{ page: 1, top: 100, bottom: 800 }] })], handMarked);

      expect(markEdge(plan, edits, null, { page: 1, top: 400 })).toEqual(sides(['Question 1 ends', false], ['Question 2 starts', true]));
    });

    it('names a cut through a found Question the way a split names it', () => {
      const plan = planWith([question('3', { regions: [{ page: 1, top: 100, bottom: 700 }] })], { layout });

      expect(markEdge(plan, {}, null, { page: 1, top: 400 })).toEqual(sides(['Question 3 ends', false], ['Question 3(a) starts', true]));
    });

    it('ends one sub-part and starts the next inside the selected Question marked by hand', () => {
      const edits = { added: [byHand(1, 100, { page: 1, top: 800 })] };
      const plan = planWith([question('1', { id: 'e1', byHand: true, regions: [{ page: 1, top: 100, bottom: 800 }] })], handMarked);

      expect(markEdge(plan, edits, 'e1', { page: 1, top: 400 })).toEqual(sides(['(a) ends', false], ['(b) starts', true]));
    });
  });
});

describe('the selected question’s panel', () => {
  const switches = (html: string) =>
    [...html.matchAll(/<button[^>]*role="switch"[^>]*>/g)].map(([tag]) => {
      const name = new RegExp(`id="${/aria-labelledby="([^"]+)"/.exec(tag)![1]}"[^>]*>([^<]*)<`).exec(html)![1];
      return [name, /aria-checked="(\w+)"/.exec(tag)![1]];
    });
  const toolbar = (html: string) => /<div(?=[^>]*role="toolbar")(?=[^>]*aria-label="Question tools")[^>]*>(.*?)<\/div>/s.exec(html)?.[1] ?? '';
  const actions = (html: string) =>
    [...toolbar(html).matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(([, attributes, content]) => ({
      name: visibleText(content.replace(/<kbd[^>]*aria-hidden="true"[^>]*>.*?<\/kbd>/gs, '')),
      keys: /aria-keyshortcuts="([^"]+)"/.exec(attributes)?.[1] ?? null,
      disabled: /\sdisabled/.test(attributes),
    }));
  const buttons = (html: string) =>
    [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(([, attributes, content]) => ({
      name: /aria-label="([^"]+)"/.exec(attributes)?.[1] ?? visibleText(content),
      keys: /aria-keyshortcuts="([^"]+)"/.exec(attributes)?.[1] ?? null,
      menu: /aria-haspopup="menu"/.test(attributes),
      disabled: /\sdisabled/.test(attributes),
    }));
  const header = (html: string) => buttons(html).filter(({ name }) => ['Undo', 'More question actions'].includes(name));
  const tools = { toolsHidden: false, behindRuleSetEditor: false, moving: false, onmove: () => {}, canStep: () => true, onstep: () => {}, onlooksright: () => {} };
  const props = { rebuilding: false, toolbar: tools, onsubparts: () => {}, ondiscard: () => {}, onback: () => {} };
  const panel = (q: PlannedQuestion, plan = planWith([q])) => render(QuestionPanel, { props: { ...props, plan, question: q } }).body;
  const threeParts = (splits: boolean[]) =>
    question('3', {
      kind: 'structured',
      subParts: ['(a)', '(b)', '(c)'].map((label, k) => ({ label, page: 1, top: 100 + 30 * k, regions: [{ page: 1, top: 100 + 30 * k, bottom: 130 + 30 * k }], split: splits[k] })),
    });

  it('shows the question’s name, its pages and what Move, Split and Merge do', () => {
    const text = visibleText(panel(question('4', { regions: [{ page: 2, top: 0, bottom: 800 }, { page: 3, top: 0, bottom: 100 }] })));

    expect(text).toContain('Question 4');
    expect(text).toContain('Pages 2–3');
    expect(text).toContain('Move changes where it starts or ends. Split gives each sub-part its own working space; Merge makes them share one.');
    expect(text).not.toContain('Move M changes');
    expect(text).not.toContain('cuts it in two');
  });

  it('has a segmented toolbar of Move and Split, with their keys, and Merge; Undo and a menu holding “Not a question” sit by the name; no Discard or Join', () => {
    const html = panel(question('2', twoParts));

    expect(actions(html).map(({ name, keys }) => [name, keys])).toEqual([
      ['Move', 'M'],
      ['Split', 'S'],
      ['Merge', null],
    ]);
    expect(header(html).map(({ name, keys, menu }) => [name, keys, menu])).toEqual([
      ['Undo', 'Control+Z Meta+Z', false],
      ['More question actions', null, true],
    ]);
    expect(visibleText(html)).not.toContain('Not a question');
    expect(visibleText(html)).not.toMatch(/Discard|Join/);
  });

  it('turns Undo on only when the paper has a change to step back from', () => {
    const undo = (onundo?: () => void) =>
      header(render(QuestionPanel, { props: { ...props, toolbar: { ...tools, onundo }, plan: planWith([question('1')]), question: question('1') } }).body).find((a) => a.name === 'Undo')?.disabled;

    expect(undo()).toBe(true);
    expect(undo(() => {})).toBe(false);
  });

  it('shows Move pressed while the student moves the question’s edges', () => {
    const pressed = (moving: boolean) =>
      /aria-pressed="(\w+)"[^>]*>\s*(?:<[^>]+>\s*)*Move/.exec(toolbar(render(QuestionPanel, { props: { ...props, toolbar: { ...tools, moving }, plan: planWith([question('1')]), question: question('1') } }).body))?.[1];

    expect(pressed(false)).toBe('false');
    expect(pressed(true)).toBe('true');
  });

  it('while moving, offers Earlier and Later for where the question starts and ends', () => {
    const html = render(QuestionPanel, { props: { ...props, toolbar: { ...tools, moving: true }, plan: planWith([question('1')]), question: question('1') } }).body;

    expect(visibleText(html)).toContain('Move where Question 1 starts or ends Each tap moves the edge one block. Starts Earlier Later Ends Earlier Later');
    expect(visibleText(panel(question('1')))).not.toContain('Earlier');
  });

  it('offers Split only while some sub-parts share working space, and Merge only while some have their own', () => {
    const offered = (q: PlannedQuestion) => Object.fromEntries(actions(panel(q)).map(({ name, disabled }) => [name, !disabled]));

    expect(offered(question('1'))).toMatchObject({ Split: false, Merge: false });
    expect(offered(threeParts([false, true, true]))).toMatchObject({ Split: false, Merge: true });
    expect(offered(threeParts([false, false, false]))).toMatchObject({ Split: true, Merge: false });
    expect(offered(threeParts([false, false, true]))).toMatchObject({ Split: true, Merge: true });
  });

  it('has a switch for each boundary when there are several', () => {
    expect(switches(panel(threeParts([false, false, true])))).toEqual([
      ['Split at (b)', 'false'],
      ['Split at (c)', 'true'],
    ]);
    expect(switches(panel(question('2', twoParts)))).toEqual([]);
  });

  it('lets the student rename a question marked by hand, and says so', () => {
    const marked = question('2', { id: 'e2', byHand: true });
    const html = render(QuestionPanel, {
      props: { ...props, plan: planWith([marked], { status: 'unreadable' }), question: marked, onrename: () => {} },
    }).body;

    expect(html).toMatch(/<input[^>]*aria-label="Question name"[^>]*value="Question 2"|<input[^>]*value="Question 2"[^>]*aria-label="Question name"/);
    expect(visibleText(html)).toContain('Marked by hand. You can rename it.');
    expect(visibleText(html)).toContain('With Mark questions Q on, click inside this question where a sub-part starts.');
    expect(visibleText(panel(question('2')))).not.toContain('Marked by hand');
  });

  it('shows only the selected question’s own warnings', () => {
    const one = question('1');
    const two = question('2', { regions: [{ page: 2, top: 0, bottom: 100 }] });
    const plan = planWith([one, two], { warnings: [{ kind: 'two-column', pages: [2], message: 'Page 2 looks like two columns.' }] });

    expect(visibleText(panel(one, plan))).not.toContain('two columns');
    expect(visibleText(panel(two, plan))).toContain('Page 2 looks like two columns.');
  });

  it('offers to make a question it was told is not a question one again', () => {
    const html = panel(question('3', { discarded: true }));
    const text = visibleText(html);

    expect(text).toContain('Not a question: its content joins the question before it.');
    expect(text).toContain('Make it a question again');
    expect(actions(html)).toEqual([]);
    expect(header(html).map(({ name }) => name)).toEqual(['Undo']);
  });
});

describe('Looks right in the editor', () => {
  const ruleSet = createRawSnippet(() => ({ render: () => '<button type="button">Rule set Question N</button>' }));
  const plan = planWith([question('1')], { layout: { pages: [] } as unknown as Plan['layout'] });
  const rowIn = (status: Row['status']): Row => ({
    id: 1,
    name: 'Midterm.pdf',
    source: { name: 'Midterm.pdf', size: 1, arrayBuffer: async () => new ArrayBuffer(0) },
    item: { name: 'Midterm.pdf', plan, worksheetPdf: new Uint8Array([1]) } as Row['item'],
    edits: {},
    rebuilding: false,
    status,
    failure: null,
    note: 'Two columns',
  });
  const panel = (status: Row['status'], question: string | null = null) =>
    render(PaperPanel, {
      props: {
        row: rowIn(status),
        options: { workingSpace: 'quarter', workingSpaceStyle: 'blank', keepFrontMatter: true },
        worksheets: 1,
        rebuilding: 0,
        onoptions: () => {},
        ruleSet,
        toolbar: { toolsHidden: false, behindRuleSetEditor: false, moving: false, onmove: () => {}, canStep: () => true, onstep: () => {}, onlooksright: () => {} },
        downloadNote: null,
        question,
        onselect: () => {},
        onedit: () => {},
      },
    }).body;
  const looksRight = (html: string) => /<button[^>]*>\s*Looks right\s*<\/button>/.test(html);

  it('offers Looks right on a paper that needs a check, with or without a question selected', () => {
    expect(looksRight(panel('worksheet-needs-check'))).toBe(true);
    expect(looksRight(panel('worksheet-needs-check', 'd1'))).toBe(true);
    expect(visibleText(panel('worksheet-needs-check'))).toContain('Needs a check');
  });

  it('does not offer it on a Ready paper', () => {
    expect(looksRight(panel('ready'))).toBe(false);
  });

  it('keeps Batch settings, with the rule set control, in reach while a question is selected', () => {
    const html = panel('ready', 'd1');

    expect(html).toMatch(/<h2[^>]*>Batch settings<\/h2>/);
    expect(html).toContain('Rule set Question N');
  });
});

describe('the editor’s top bar', () => {
  const layout = { pageSize: [600, 800], printed: [[]], bands: [{ top: 0, bottom: 800 }] } as unknown as Plan['layout'];
  const rowWith = (plan: Plan, worksheetPdf: Uint8Array | null, status: Row['status']): Row => ({
    id: 1,
    name: 'Midterm.pdf',
    source: { name: 'Midterm.pdf', size: 1, arrayBuffer: async () => new ArrayBuffer(0) },
    item: { name: 'Midterm.pdf', plan, worksheetPdf } as Row['item'],
    edits: {},
    rebuilding: false,
    status,
    failure: null,
    note: '',
  });
  const scan = rowWith(planWith([], { status: 'unreadable', layout }), null, 'needs-check');
  const found = rowWith(planWith([question('1')], { layout }), new Uint8Array([1]), 'ready');
  const bar = (row: Row, view: 'worksheet' | 'source' = 'worksheet') =>
    render(PageCanvas, {
      props: { row, view, ruleSetName: 'Question N', readyCount: 0, question: null, onview: () => {}, onselect: () => {}, ondownload: () => {}, onfailure: {} },
    }).body;
  const button = (html: string, name: string) => new RegExp(`<button[^>]*>\\s*(?:<[^>]+>\\s*)*${name}\\s*</button>`).exec(html)?.[0] ?? '';

  it('shows Worksheet as unavailable, not chosen, and says why, while a paper has no worksheet', () => {
    const worksheet = button(bar(scan), 'Worksheet');

    expect(worksheet).toMatch(/\sdisabled/);
    expect(worksheet).toContain('aria-pressed="false"');
    expect(worksheet).not.toMatch(/class="[^"]*\bon\b/);
    expect(worksheet).toContain(`title="${NO_WORKSHEET_YET}"`);
  });

  it('shows Worksheet as chosen on a paper that has one, with no reason attached', () => {
    const worksheet = button(bar(found), 'Worksheet');

    expect(worksheet).toContain('aria-pressed="true"');
    expect(worksheet).not.toContain('title=');
  });

  it('turns Mark questions into Done while marking, named as the way out of the mode, on the same key', () => {
    const marking = render(PageCanvas, {
      props: { row: scan, view: 'source', tool: 'mark', ruleSetName: 'Question N', readyCount: 0, question: null, onview: () => {}, onselect: () => {}, ondownload: () => {}, onfailure: {} },
    }).body;
    const done = button(marking, 'Done');

    expect(done).toContain('aria-label="Done marking questions"');
    expect(done).toContain('aria-keyshortcuts="Q"');
    expect(done).toMatch(/class="[^"]*\bbtn\b/);
    expect(done).not.toContain('aria-pressed');
    expect(button(marking, 'Mark questions')).toBe('');
    expect(button(bar(scan, 'source'), 'Mark questions')).not.toContain('aria-pressed');
  });

  it('offers Mark questions on every paper Margin can edit, including one whose questions it found', () => {
    expect(button(bar(found), 'Mark questions')).toContain('aria-keyshortcuts="Q"');
    expect(button(bar(scan), 'Mark questions')).toContain('aria-keyshortcuts="Q"');
  });
});
