import { describe, expect, it } from 'vitest';
import type { Plan, PlannedQuestion } from '../../src/engine';
import { planSummary, reviewOverlays, toggleOverride } from '../../src/ui/review/review';

const question = (number: string, change: Partial<PlannedQuestion> = {}): PlannedQuestion => ({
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
  pageCount: 2,
  ignoreZones: { mode: 'auto', zones: [] },
  frontMatter: null,
  endMarker: null,
  questions,
  rejectedCandidates: [],
  warnings: [],
  ...change,
});

describe('the per-file summary', () => {
  it('counts Questions and how many are split', () => {
    const plan = planWith([
      question('1', { kind: 'structured', split: true }),
      question('2'),
      question('3', { kind: 'mcq', split: true }),
      question('4', { kind: 'structured', split: false }),
    ]);
    expect(planSummary(plan)).toBe('4 Questions, 2 split');
  });

  it('says one Question in the singular and leaves out "split" when none is', () => {
    expect(planSummary(planWith([question('1')]))).toBe('1 Question');
  });

  it('leaves discarded Questions out of the counts, and says how many were discarded', () => {
    const plan = planWith([question('1', { kind: 'structured', split: true }), question('2', { kind: 'structured', split: true, discarded: true }), question('3')]);
    expect(planSummary(plan)).toBe('2 Questions, 1 split, 1 discarded');
  });

  it('gives the reason when there is no Worksheet', () => {
    expect(planSummary(planWith([], { status: 'no-questions', message: 'No Questions found.' }))).toBe('No Questions found.');
  });
});

describe('Review changes', () => {
  it('flips a Question and flips it back', () => {
    const once = toggleOverride({}, 'splitFlips', '3');
    expect(once).toEqual({ splitFlips: ['3'] });
    expect(toggleOverride(once, 'splitFlips', '3')).toEqual({ splitFlips: [] });
  });

  it('discards and restores a Question without touching split flips', () => {
    const overrides = toggleOverride({ splitFlips: ['1'] }, 'discarded', '2');
    expect(overrides).toEqual({ splitFlips: ['1'], discarded: ['2'] });
    expect(toggleOverride(overrides, 'discarded', '2')).toEqual({ splitFlips: ['1'], discarded: [] });
  });
});

describe('the Review page view', () => {
  it('highlights each Question, its Sub-parts when split, and rejected label matches with their reason, as fractions of page height', () => {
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

    expect(reviewOverlays(plan, [1000, 800])).toEqual([
      [
        { kind: 'question', number: '1', top: 0.1, bottom: 0.5, label: 'Question 1', discarded: false },
        { kind: 'sub-part', number: '1', top: 0.1, bottom: 0.3, label: '(a)' },
        { kind: 'sub-part', number: '1', top: 0.3, bottom: 0.5, label: '(b)' },
        { kind: 'question', number: '2', top: 0.5, bottom: 0.8, label: 'Question 2', discarded: false },
      ],
      [
        { kind: 'question', number: '2', top: 0, bottom: 0.25, label: 'Question 2 (cont.)', discarded: false },
        { kind: 'question', number: '3', top: 0.25, bottom: 0.5, label: 'Question 3 (discarded)', discarded: true },
        { kind: 'rejected', top: 0.375, bottom: 0.375, label: '"Question 9 of last week": out of sequence' },
      ],
    ]);
  });
});

describe('the Review panel', () => {
  const visibleText = (html: string) =>
    html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  it('lists each Question with split and discard choices, and rejected label matches with their reason', async () => {
    const { render } = await import('svelte/server');
    const { default: ReviewPanel } = await import('../../src/ui/review/ReviewPanel.svelte');
    const plan = planWith(
      [question('1', { kind: 'structured', split: true }), question('2'), question('3', { discarded: true })],
      {
        rejectedCandidates: [
          { number: '9', labelText: 'Question 9', lineText: 'Question 9 of last week', page: 2, top: 300, reason: 'out-of-sequence' },
        ],
      },
    );
    const source = { name: 'a.pdf', size: 1, arrayBuffer: async () => new ArrayBuffer(0) };
    const html = render(ReviewPanel, { props: { source, plan, overrides: {}, onchange: () => {}, onclose: () => {} } }).body;
    const text = visibleText(html);

    expect(text).toContain('Question 1');
    expect(text).toContain('Split at Sub-parts');
    expect(text).toContain('Discard');
    expect(text).toContain('Page 2: "Question 9 of last week": out of sequence');
    // A plain Question has no Sub-parts to split at.
    const splitBoxes = [...html.matchAll(/<input[^>]*data-split="(\d+)"[^>]*>/g)].map((m) => [m[1], /\bdisabled\b/.test(m[0]), /\bchecked\b/.test(m[0])]);
    expect(splitBoxes).toEqual([
      ['1', false, true],
      ['2', true, false],
      ['3', true, false],
    ]);
  });
});
