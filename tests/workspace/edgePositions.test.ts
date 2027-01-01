import { describe, expect, it } from 'vitest';
import { nudge } from '../../src/workspace/edgePositions';

describe('nudging a position', () => {
  const heights = [800, 600];

  it('nudges a position up or down, across a page break, and never off the paper', () => {
    expect(nudge({ page: 1, top: 500 }, 8, heights)).toEqual({ page: 1, top: 508 });
    expect(nudge({ page: 1, top: 796 }, 8, heights)).toEqual({ page: 2, top: 4 });
    expect(nudge({ page: 2, top: 4 }, -8, heights)).toEqual({ page: 1, top: 796 });
    expect(nudge({ page: 1, top: 4 }, -8, heights)).toEqual({ page: 1, top: 0 });
    expect(nudge({ page: 2, top: 596 }, 8, heights)).toEqual({ page: 2, top: 600 });
  });
});
