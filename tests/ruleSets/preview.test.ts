import { describe, expect, it } from 'vitest';
import type { Plan } from '../../src/engine';
import { dragBand, manualFromAuto, previewOverlays, readout } from '../../src/ui/ruleSets/preview';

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
  warnings: [],
};

describe('Rule Set preview', () => {
  it('lays each page out as Ignore Zone shading, Question highlights and the End Marker, as fractions of page height', () => {
    expect(previewOverlays(plan, [800, 800])).toEqual([
      [
        { kind: 'ignore', top: 0.95, bottom: 1 },
        { kind: 'question', top: 0.125, bottom: 0.625, label: 'Question 1 · 1 working space' },
        { kind: 'question', top: 0.625, bottom: 0.95, label: 'Question 2 · 1 working space' },
      ],
      [
        { kind: 'ignore', top: 0, bottom: 0.1 },
        { kind: 'ignore', top: 0.95, bottom: 1 },
        { kind: 'question', top: 0.1, bottom: 0.375, label: 'Question 2 (cont.)' },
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

  it('outlines each sub-part of a split question', () => {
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
            { label: '(b)', page: 1, top: 300, regions: [{ page: 1, top: 300, bottom: 500 }], split: true },
          ],
        },
      ],
    };
    expect(previewOverlays(split, [800])).toEqual([
      [
        { kind: 'question', top: 0.125, bottom: 0.625, label: 'Question 1 · 2 working spaces' },
        { kind: 'part', top: 0.125, bottom: 0.375, label: '(a)' },
        { kind: 'part', top: 0.375, bottom: 0.625, label: '(b)' },
      ],
    ]);
  });

  it('tags each question with the working spaces the Split Policy gives it', () => {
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
    const tag = (p: Plan) => previewOverlays(p, [800])[0].find((b) => b.kind === 'question')?.label;
    expect(tag(structured(true))).toBe('Question 1 · 3 working spaces');
    expect(tag(structured(false))).toBe('Question 1 · 1 working space');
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
    expect(readout({ ...plan, status: 'no-questions', questions: [] })).toBe('Finds no questions');
    expect(readout({ ...plan, status: 'unreadable', questions: [] })).toBe('Finds no questions');
  });
});
