import { describe, expect, it } from 'vitest';
import type { BuildResult, Plan } from '../../src/engine';
import { paperGroups, previewPapers, startPaper, withPreviewOnly } from '../../src/ui/ruleSets/previewPapers';
import { Workspace, type WorkspaceState } from '../../src/workspace';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const plan = (status: Plan['status'], extra: Partial<Plan> = {}): Plan => ({
  status,
  pageCount: 1,
  ignoreZones: { mode: 'auto', zones: [] },
  frontMatter: null,
  endMarker: null,
  questions: [],
  detected: [],
  rejectedCandidates: [],
  nearMisses: [],
  warnings: [],
  ...extra,
});

const ready: BuildResult = { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) };

async function batchOf(outcomes: Record<string, BuildResult>): Promise<WorkspaceState> {
  const workspace = new Workspace({
    build: (bytes) => Promise.resolve(outcomes[new TextDecoder().decode(bytes)]),
    save: () => {},
    ruleSet: questionNRuleSet,
    options: defaultOptions,
  });
  const files = Object.keys(outcomes).map((name) => ({ name, size: 1, arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer }));
  await workspace.add(files);
  return workspace.state;
}

const mixed = {
  'CS2040 AY23-24 Sem 1.pdf': ready,
  'Scanned midterm.pdf': { plan: plan('unreadable'), worksheetPdf: null },
  'Practice set.pdf': { plan: plan('no-questions'), worksheetPdf: null },
  'Locked final.pdf': { plan: plan('invalid', { invalidReason: 'password' }), worksheetPdf: null },
  'Torn tutorial.pdf': { plan: plan('invalid', { invalidReason: 'damaged' }), worksheetPdf: null },
  'MA1521 Tutorial 3.pdf': ready,
};

const names = (papers: { name: string }[]) => papers.map((p) => p.name);

describe('papers the rule set preview can show', () => {
  it('are the batch papers Margin can read, including ones where it found no questions', async () => {
    const state = await batchOf(mixed);
    expect(names(previewPapers(state.rows))).toEqual(['CS2040 AY23-24 Sem 1.pdf', 'Practice set.pdf', 'MA1521 Tutorial 3.pdf']);
  });

  it('leave out a scan even once its questions are marked by hand, since it has no text to preview', async () => {
    const state = await batchOf({ ...mixed, 'Scanned midterm.pdf': { plan: plan('unreadable'), worksheetPdf: new Uint8Array([1]) } });
    expect(names(previewPapers(state.rows))).toEqual(['CS2040 AY23-24 Sem 1.pdf', 'Practice set.pdf', 'MA1521 Tutorial 3.pdf']);
  });

  it('carry the file the student dropped, so the preview reads the same bytes', async () => {
    const state = await batchOf(mixed);
    const [first] = previewPapers(state.rows);
    expect(new TextDecoder().decode(await first.source.arrayBuffer())).toBe('CS2040 AY23-24 Sem 1.pdf');
  });
});

describe('a PDF chosen only for the preview', () => {
  const chosen = { name: 'Tutorial 4.pdf', size: 1, arrayBuffer: async () => new ArrayBuffer(1) };

  it('is listed after the batch papers, marked as not part of the batch', async () => {
    const state = await batchOf(mixed);
    const papers = withPreviewOnly(previewPapers(state.rows), chosen);
    expect(names(papers)).toEqual(['CS2040 AY23-24 Sem 1.pdf', 'Practice set.pdf', 'MA1521 Tutorial 3.pdf', 'Tutorial 4.pdf']);
    expect(papers.map((p) => p.id === null)).toEqual([false, false, false, true]);
    expect(papers[3].source).toBe(chosen);
  });

  it('leaves the list alone until one is chosen', async () => {
    const state = await batchOf(mixed);
    expect(names(withPreviewOnly(previewPapers(state.rows), null))).toEqual(['CS2040 AY23-24 Sem 1.pdf', 'Practice set.pdf', 'MA1521 Tutorial 3.pdf']);
  });

  it('doesn’t take the preview off the open paper', async () => {
    const state = await batchOf(mixed);
    const open = state.rows.find((r) => r.name === 'Practice set.pdf')!;
    expect(startPaper(withPreviewOnly(previewPapers(state.rows), chosen), open.id)?.name).toBe('Practice set.pdf');
  });

  it('is the paper shown when the batch is empty', () => {
    expect(startPaper(withPreviewOnly([], chosen), null)?.name).toBe('Tutorial 4.pdf');
  });
});

describe('the paper the preview starts on', () => {
  it('is the paper selected in the workspace', async () => {
    const state = await batchOf(mixed);
    const selected = state.rows.find((r) => r.name === 'MA1521 Tutorial 3.pdf')!;
    expect(startPaper(previewPapers(state.rows), selected.id)?.name).toBe('MA1521 Tutorial 3.pdf');
  });

  it('is the first readable paper when the selected one can’t be previewed', async () => {
    const state = await batchOf(mixed);
    const locked = state.rows.find((r) => r.name === 'Locked final.pdf')!;
    expect(startPaper(previewPapers(state.rows), locked.id)?.name).toBe('CS2040 AY23-24 Sem 1.pdf');
    expect(startPaper(previewPapers(state.rows), null)?.name).toBe('CS2040 AY23-24 Sem 1.pdf');
  });

  it('is none before any drop', () => {
    expect(startPaper([], null)).toBeNull();
  });
});

describe('the paper picker', () => {
  it('lists a short batch as it is, without groups', async () => {
    const state = await batchOf(mixed);
    expect(paperGroups(previewPapers(state.rows))).toBeNull();
  });

  it('groups a long batch by course code, in course order, with other papers last', async () => {
    const state = await batchOf({
      'MA1521 Tutorial 1.pdf': ready,
      'CS2040 AY23-24 Sem 1.pdf': ready,
      'Practice set.pdf': ready,
      'MA1521 Tutorial 2.pdf': ready,
      'cs2040 AY22-23 Sem 2.pdf': ready,
      'ST2334 Midterm.pdf': ready,
      'MA1521 Tutorial 3.pdf': ready,
      'Lecture 4 problems.pdf': ready,
      'CS2040S Tutorial 1.pdf': ready,
    });
    const groups = paperGroups(previewPapers(state.rows))!;
    expect(groups.map((g) => [g.course, names(g.papers)])).toEqual([
      ['CS2040', ['CS2040 AY23-24 Sem 1.pdf', 'cs2040 AY22-23 Sem 2.pdf']],
      ['CS2040S', ['CS2040S Tutorial 1.pdf']],
      ['MA1521', ['MA1521 Tutorial 1.pdf', 'MA1521 Tutorial 2.pdf', 'MA1521 Tutorial 3.pdf']],
      ['ST2334', ['ST2334 Midterm.pdf']],
      ['Other papers', ['Practice set.pdf', 'Lecture 4 problems.pdf']],
    ]);
  });
});
