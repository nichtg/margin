import { describe, expect, it } from 'vitest';
import { makeLandingPaper } from '../../scripts/landingPaper';

// The landing page draws its before/after and editor loops from this synthetic paper.
// Run `npm run landing:paper` to write the generated file again after changing the script.
describe('the landing page paper', async () => {
  const paper = await makeLandingPaper();

  it('is the file the landing page draws', async () => {
    await expect(`${JSON.stringify(paper, null, 2)}\n`).toMatchFileSnapshot('../../src/ui/landing/paper.json');
  });

  it('lists the blocks Margin found, in page order', () => {
    expect(paper.blocks.map((b) => b.label)).toEqual([
      null,
      'Question 1 (a)',
      'Question 1 (b)',
      'Question 2',
      'Question 3 (a)',
      'Question 3 (b)',
      'Question 4',
    ]);
    const tops = paper.blocks.map((b) => b.source.top);
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
  });

  it('gives working space under every question and sub-part, and none to the heading', () => {
    const [heading, ...questions] = paper.blocks;
    expect(heading.workingSpace).toBe(0);
    for (const q of questions) expect(q.workingSpace).toBeGreaterThan(100);
  });

  it('places the worksheet blocks one after another down the pages', () => {
    const at = paper.blocks.map((b) => (b.worksheet.page - 1) * paper.pageSize[1] + b.worksheet.top);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(paper.blocks[0].worksheet).toEqual({ page: 1, top: expect.any(Number) });
    expect(paper.blocks.at(-1)!.worksheet.page).toBeGreaterThan(1);
  });

  it('keeps each line with its block', () => {
    const q1b = paper.blocks[2];
    expect(q1b.lines.map((l) => l.text)).toContain('tangent there.');
    for (const block of paper.blocks) {
      for (const line of block.lines) expect(line.top).toBeGreaterThanOrEqual(0);
    }
  });
});
