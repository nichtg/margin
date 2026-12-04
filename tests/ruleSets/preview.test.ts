import { describe, expect, it } from 'vitest';
import type { Plan } from '../../src/engine';
import { dragBand, manualFromAuto, previewOverlays } from '../../src/ui/ruleSets/preview';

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
    { id: 'd1', number: '1', labelText: 'Question 1', regions: [{ page: 1, top: 100, bottom: 500 }], kind: 'plain', subParts: [], split: false, discarded: false },
    {
      id: 'd2',
      number: '2',
      labelText: 'Question 2',
      regions: [
        { page: 1, top: 500, bottom: 760 },
        { page: 2, top: 80, bottom: 300 },
      ],
      kind: 'plain', subParts: [], split: false, discarded: false,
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
        { kind: 'question', top: 0.125, bottom: 0.625, label: 'Question 1' },
        { kind: 'question', top: 0.625, bottom: 0.95, label: 'Question 2' },
      ],
      [
        { kind: 'ignore', top: 0, bottom: 0.1 },
        { kind: 'ignore', top: 0.95, bottom: 1 },
        { kind: 'question', top: 0.1, bottom: 0.375, label: 'Question 2 (cont.)' },
        { kind: 'end', top: 0.375, bottom: 0.375, label: 'End Marker: END OF PAPER' },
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
});
