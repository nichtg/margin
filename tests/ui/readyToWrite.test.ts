import { describe, expect, it } from 'vitest';
import { printedPage, tabletPage } from '../../src/ui/landing/desk';

const labels = (page: typeof printedPage) => page.placed.map((p) => p.block.label);

describe('the pages on the desk', () => {
  it('fits Question 1 (a) and (b) on the printed page, a quarter page of lined Working Space each', () => {
    expect(labels(printedPage)).toEqual([null, 'Question 1 (a)', 'Question 1 (b)']);
    expect(printedPage.placed.map((p) => Math.round(p.space))).toEqual([0, 210, 210]);
    expect(printedPage.ruling).toBe('lined');
  });

  it('fits only Question 1 (a) on the tablet, half a page of grid Working Space', () => {
    expect(labels(tabletPage)).toEqual([null, 'Question 1 (a)']);
    expect(tabletPage.placed.map((p) => Math.round(p.space))).toEqual([0, 421]);
    expect(tabletPage.ruling).toBe('grid');
  });

  it('stacks each question under the one before', () => {
    expect(printedPage.placed.map((p) => Math.round(p.top * 100) / 100)).toEqual([36, 82.75, 366.97]);
  });
});
