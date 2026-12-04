import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { Plan, PlannedQuestion } from '../../src/engine';
import { editorOverlays, pageRange, questionWarnings, statusLine, zoomStep } from '../../src/ui/editor/editor';
import QuestionPanel from '../../src/ui/editor/QuestionPanel.svelte';

const question = (number: string, change: Partial<PlannedQuestion> = {}): PlannedQuestion => ({
  id: `d${number}`,
  number,
  labelText: `Question ${number}`,
  regions: [{ page: 1, top: 100, bottom: 200 }],
  kind: 'plain',
  subParts: [],
  split: false,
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
  split: true,
  subParts: [
    { label: '(a)', page: 1, top: 100, regions: [{ page: 1, top: 100, bottom: 150 }] },
    { label: '(b)', page: 1, top: 150, regions: [{ page: 1, top: 150, bottom: 200 }] },
  ],
};

describe('the editor’s page view', () => {
  it('draws each question by its id, its sub-parts when split, and skipped label matches, as fractions of page height', () => {
    const plan = planWith(
      [
        question('1', {
          kind: 'structured',
          split: true,
          regions: [{ page: 1, top: 100, bottom: 500 }],
          subParts: [
            { label: '(a)', page: 1, top: 100, regions: [{ page: 1, top: 100, bottom: 300 }] },
            { label: '(b)', page: 1, top: 300, regions: [{ page: 1, top: 300, bottom: 500 }] },
          ],
        }),
        question('2', {
          kind: 'structured',
          split: false,
          regions: [
            { page: 1, top: 500, bottom: 800 },
            { page: 2, top: 0, bottom: 200 },
          ],
          subParts: [{ label: '(a)', page: 1, top: 520, regions: [{ page: 1, top: 520, bottom: 800 }] }],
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
        { kind: 'sub-part', id: 'd1', top: 0.1, bottom: 0.3, label: '(a)' },
        { kind: 'sub-part', id: 'd1', top: 0.3, bottom: 0.5, label: '(b)' },
        { kind: 'question', id: 'd2', top: 0.5, bottom: 0.8, label: 'Question 2', first: true, discarded: false },
      ],
      [
        { kind: 'question', id: 'd2', top: 0, bottom: 0.25, label: 'Question 2 (cont.)', first: false, discarded: false },
        { kind: 'question', id: 'd3', top: 0.25, bottom: 0.5, label: 'Question 3 (not a question)', first: true, discarded: true },
        { kind: 'rejected', top: 0.375, bottom: 0.375, label: '“Question 9 of last week”: out of sequence' },
      ],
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

describe('the selected question’s panel', () => {
  const panel = (q: PlannedQuestion, plan = planWith([q])) =>
    render(QuestionPanel, { props: { plan, question: q, busy: false, onsplit: () => {}, ondiscard: () => {}, onback: () => {} } }).body;

  it('shows the question’s name, its pages, the tool hint and a quiet “Not a question”', () => {
    const text = visibleText(panel(question('4', { regions: [{ page: 2, top: 0, bottom: 800 }, { page: 3, top: 0, bottom: 100 }] })));

    expect(text).toContain('Question 4');
    expect(text).toContain('Pages 2–3');
    expect(text).toContain('Move M changes where it starts or ends. Split S cuts it in two.');
    expect(text).toContain('Not a question');
  });

  it('shows the sub-part switch only when the question has sub-parts', () => {
    const plain = panel(question('1'));
    const parts = panel(question('2', twoParts));

    expect(visibleText(plain)).not.toContain('Split at sub-parts');
    expect(visibleText(parts)).toContain('Split at sub-parts');
    expect(parts).toMatch(/role="switch"[^>]*aria-checked="true"|aria-checked="true"[^>]*role="switch"/);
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
