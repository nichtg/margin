import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { Plan, PlannedQuestion, RejectedCandidate, RejectedReason } from '../../src/engine';
import { editorOverlays, markPoint, markTarget, nudge, pageRange, positionText, questionEdges, questionWarnings, splitPoint, statusLine, zoomStep } from '../../src/ui/editor/editor';
import QuestionPanel from '../../src/ui/editor/QuestionPanel.svelte';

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
  it('draws each question by its id, its sub-parts when split at any of them, and skipped label matches, as fractions of page height', () => {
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
        question('3', { discarded: true, regions: [{ page: 2, top: 200, bottom: 400 }] }),
      ],
      {
        rejectedCandidates: [
          { number: '9', labelText: 'Question 9', lineText: 'Question 9 of last week', page: 2, top: 300, reason: 'out-of-sequence' },
        ],
      },
    );

    expect(editorOverlays(plan, [1000, 800])).toEqual([
      [
        { kind: 'question', id: 'd1', top: 0.1, bottom: 0.5, label: 'Question 1', first: true, discarded: false },
        { kind: 'sub-part', id: 'd1', top: 0.1, bottom: 0.3, label: '(a)', merged: false },
        { kind: 'sub-part', id: 'd1', top: 0.3, bottom: 0.4, label: '(b)', merged: false },
        { kind: 'sub-part', id: 'd1', top: 0.4, bottom: 0.5, label: '(c)', merged: true },
        { kind: 'question', id: 'd2', top: 0.5, bottom: 0.8, label: 'Question 2', first: true, discarded: false },
      ],
      [
        { kind: 'question', id: 'd2', top: 0, bottom: 0.25, label: 'Question 2 (cont.)', first: false, discarded: false },
        { kind: 'question', id: 'd3', top: 0.25, bottom: 0.5, label: 'Question 3 (not a question)', first: true, discarded: true },
        { kind: 'rejected', top: 0.375, bottom: 0.375, label: '“Question 9 of last week”: out of sequence', candidate: plan.rejectedCandidates[0] },
      ],
    ]);
  });

  it('marks the content after the last question as left out of the worksheet', () => {
    const bands = [{ top: 50, bottom: 950 }, { top: 40, bottom: 760 }, { top: 50, bottom: 950 }];
    // Printed lines on pages 1 and 2 below where Question 1 ends; page 3 is blank.
    const printed = [[{ top: 100, bottom: 590 }, { top: 700, bottom: 720 }], [{ top: 100, bottom: 120 }], []];
    const layout = { pageSize: [600, 1000] as [number, number], printed, bands };
    const plan = planWith([question('1', { regions: [{ page: 1, top: 100, bottom: 600 }] })], { layout });

    const leftOut = editorOverlays(plan, [1000, 800, 1000]).map((boxes) => boxes.filter((box) => box.kind === 'left-out'));

    const label = 'Left out of the worksheet';
    expect(leftOut).toEqual([[{ kind: 'left-out', top: 0.6, bottom: 0.95, label }], [{ kind: 'left-out', top: 0.05, bottom: 0.95, label }], []]);
    // Blank space after the last question is not content, so nothing is marked.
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
});

describe('moving and splitting on the page', () => {
  const heights = [800, 600];

  it('offers a handle at the start and the end of a question, named for it', () => {
    const q = question('2', { regions: [{ page: 1, top: 500, bottom: 790 }, { page: 2, top: 40, bottom: 120 }] });

    expect(questionEdges(q)).toEqual([
      { edge: 'start', at: { page: 1, top: 500 }, label: 'Start of Question 2' },
      { edge: 'end', at: { page: 2, top: 120 }, label: 'End of Question 2' },
    ]);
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

  it('starts the split line halfway down the question’s first region', () => {
    expect(splitPoint(question('1', { regions: [{ page: 1, top: 100, bottom: 300 }, { page: 2, top: 0, bottom: 50 }] }))).toEqual({ page: 1, top: 200 });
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
});

describe('the selected question’s panel', () => {
  // Each switch's name, through its aria-labelledby, and whether it is on.
  const switches = (html: string) =>
    [...html.matchAll(/<button[^>]*role="switch"[^>]*>/g)].map(([tag]) => {
      const name = new RegExp(`id="${/aria-labelledby="([^"]+)"/.exec(tag)![1]}"[^>]*>([^<]*)<`).exec(html)![1];
      return [name, /aria-checked="(\w+)"/.exec(tag)![1]];
    });
  const panel = (q: PlannedQuestion, plan = planWith([q])) =>
    render(QuestionPanel, { props: { plan, question: q, rebuilding: false, onsubparts: () => {}, ondiscard: () => {}, onback: () => {} } }).body;

  it('shows the question’s name, its pages, the tool hint and a quiet “Not a question”', () => {
    const text = visibleText(panel(question('4', { regions: [{ page: 2, top: 0, bottom: 800 }, { page: 3, top: 0, bottom: 100 }] })));

    expect(text).toContain('Question 4');
    expect(text).toContain('Pages 2–3');
    expect(text).toContain('Move M changes where it starts or ends. Split S cuts it in two.');
    expect(text).toContain('Not a question');
  });

  it('lets the student rename a question marked by hand, and says so', () => {
    const marked = question('2', { id: 'e2', byHand: true });
    const html = render(QuestionPanel, {
      props: { plan: planWith([marked], { status: 'unreadable' }), question: marked, rebuilding: false, onsubparts: () => {}, ondiscard: () => {}, onback: () => {}, onrename: () => {} },
    }).body;

    expect(html).toMatch(/<input[^>]*aria-label="Question name"[^>]*value="Question 2"|<input[^>]*value="Question 2"[^>]*aria-label="Question name"/);
    expect(visibleText(html)).toContain('Marked by hand. You can rename it.');
    expect(visibleText(html)).toContain('With Mark questions Q on, click inside this question where a sub-part starts.');
    expect(visibleText(panel(question('2')))).not.toContain('Marked by hand');
  });

  it('shows the sub-part switch only when the question has sub-parts', () => {
    const plain = panel(question('1'));
    const parts = panel(question('2', twoParts));

    expect(visibleText(plain)).not.toContain('Split at sub-parts');
    expect(visibleText(parts)).toContain('Split at sub-parts');
    expect(switches(parts)).toEqual([['Split at sub-parts', 'true']]);
  });

  it('has a switch for each boundary when there are several, with the whole-question switch on only when every one is split', () => {
    const three = panel(
      question('3', {
        kind: 'structured',
        subParts: [
          { label: '(a)', page: 1, top: 100, regions: [{ page: 1, top: 100, bottom: 130 }], split: false },
          { label: '(b)', page: 1, top: 130, regions: [{ page: 1, top: 130, bottom: 160 }], split: false },
          { label: '(c)', page: 1, top: 160, regions: [{ page: 1, top: 160, bottom: 200 }], split: true },
        ],
      }),
    );

    expect(switches(three)).toEqual([
      ['Split at sub-parts', 'false'],
      ['Split at (b)', 'false'],
      ['Split at (c)', 'true'],
    ]);
  });

  it('shows only the selected question’s own warnings', () => {
    const one = question('1');
    const two = question('2', { regions: [{ page: 2, top: 0, bottom: 100 }] });
    const plan = planWith([one, two], { warnings: [{ kind: 'two-column', pages: [2], message: 'Page 2 looks like two columns.' }] });

    expect(visibleText(panel(one, plan))).not.toContain('two columns');
    expect(visibleText(panel(two, plan))).toContain('Page 2 looks like two columns.');
  });

  it('offers to make a question it was told is not a question one again', () => {
    const text = visibleText(panel(question('3', { discarded: true })));

    expect(text).toContain('Not a question: its content joins the question before it.');
    expect(text).toContain('Make it a question again');
    expect(text).not.toContain('Move M');
  });
});
