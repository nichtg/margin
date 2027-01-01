import { describe, expect, it } from 'vitest';
import type { Plan, PlanLayout, PlannedQuestion, RejectedCandidate } from '../../src/engine';
import { applyEditorEdits } from '../../src/engine/editorEdits';
import { gatedBuild, okPlan, onePageLayout, paper, workspaceWith } from '../support/gatedBuild';
import { defaultOptions } from '../support/ruleSets';

const scannedPlan: Plan = { ...okPlan(0), status: 'unreadable' };

const foundQuestion = (number: number, top: number, bottom: number): PlannedQuestion => ({
  ...okPlan(number).questions[number - 1],
  regions: [{ page: 1, top, bottom }],
});
const foundQuestions = [foundQuestion(1, 100, 500), foundQuestion(2, 500, 842)];
const foundPlan: Plan = { ...okPlan(), questions: foundQuestions, detected: foundQuestions };

const lineTops = [100, 130, 200, 300, 330, 500, 530];
const printedLayout: PlanLayout = { ...onePageLayout, printed: [lineTops.map((top) => ({ top, bottom: top + 12 }))] };
const printedQuestions = [foundQuestion(1, 100, 216), foundQuestion(2, 300, 346), foundQuestion(3, 500, 546)];
const printedPlan: Plan = { ...okPlan(3), layout: printedLayout, questions: printedQuestions, detected: printedQuestions };
const moreBelow = { top: 700, bottom: 712 };
const planWithMoreBelow: Plan = { ...printedPlan, layout: { ...printedLayout, printed: [[...printedLayout.printed[0], moreBelow]] } };

async function openPapers(papers: Record<string, Plan>) {
  const gate = gatedBuild();
  const view = workspaceWith(gate);
  const worksheetOf = (plan: Plan) => (plan.questions.length ? new Uint8Array([1]) : null);
  const adding = view.workspace.add(Object.keys(papers).map((name) => paper(name)));
  for (const [name, plan] of Object.entries(papers)) await gate.finish(name, { plan, worksheetPdf: worksheetOf(plan) });
  await adding;
  view.workspace.open(0);
  const firstBuilds = gate.requests.length;
  const rebuilds = () => gate.requests.slice(firstBuilds);
  async function finishRebuild(name = Object.keys(papers)[0]) {
    await gate.settle();
    const { edits, previousPlan } = gate.requests.findLast((r) => r.name === name)!.request;
    const found = structuredClone(previousPlan!);
    const plan = { ...found, questions: applyEditorEdits(found.detected, edits, found.layout) };
    await gate.finish(name, { plan, worksheetPdf: worksheetOf(plan) });
  }
  const current = () => view.current().currentPlan!.questions;
  return { ...view, state: view.current, current, rebuilds, finishRebuild };
}

const ranges = (questions: readonly PlannedQuestion[]) => questions.map((q) => q.regions.map((r) => [r.page, r.top, r.bottom]));
const at = (top: number, page = 1) => ({ page, top });

describe('Workspace: marking Questions while the paper rebuilds', () => {
  it('ends the first marked Question at the second mark', async () => {
    const { workspace, current } = await openPapers({ 'scan.pdf': scannedPlan });

    workspace.mark(at(100));
    workspace.mark(at(300));

    expect(ranges(current())).toEqual([[[1, 100, 300]], [[1, 300, 842]]]);
  });

  it('makes one Question, one Undo step and no second rebuild from the same mark twice', async () => {
    const { workspace, state, current, rebuilds, finishRebuild } = await openPapers({ 'scan.pdf': scannedPlan });

    expect(workspace.mark(at(100))).toBe(true);
    expect(workspace.mark(at(100))).toBe(false);
    expect(ranges(current())).toEqual([[[1, 100, 842]]]);
    await finishRebuild();

    expect(rebuilds()).toHaveLength(1);
    void workspace.undoEdit(0);
    expect(current()).toEqual([]);
    expect(state().canUndoEdit).toBe(false);
  });

  it('makes no empty Question from the same mark twice above the content of a page', async () => {
    const headed: PlanLayout = { ...onePageLayout, printed: [[{ top: 90, bottom: 700 }]], bands: [{ top: 60, bottom: 842 }] };
    const { workspace, current } = await openPapers({ 'notes.pdf': { ...okPlan(0), status: 'no-questions', layout: headed } });

    workspace.mark(at(20));

    expect(workspace.mark(at(20))).toBe(false);
    expect(ranges(current())).toEqual([[[1, 60, 704]]]);
  });

  it('cuts a found Question into three pieces that share no content', async () => {
    const { workspace, current } = await openPapers({ 'found.pdf': foundPlan });

    workspace.mark(at(300));
    workspace.mark(at(200));

    expect(current().map((q) => q.labelText)).toEqual(['Question 1', 'Question 1(a)', 'Question 1(b)', 'Question 2']);
    expect(ranges(current())).toEqual([[[1, 100, 200]], [[1, 200, 300]], [[1, 300, 500]], [[1, 500, 842]]]);
  });

  it('keeps both Sub-parts marked in a hand-marked Question, and lets the selection decide what a mark makes', async () => {
    const { workspace, current } = await openPapers({ 'scan.pdf': scannedPlan });
    workspace.mark(at(100));
    workspace.selectQuestion(current()[0].id);

    workspace.mark(at(500));
    workspace.mark(at(300));
    expect(current().map((q) => q.subParts.map((s) => [s.label, s.top]))).toEqual([[['(a)', 100], ['(b)', 300], ['(c)', 500]]]);

    workspace.selectQuestion(null);
    workspace.mark(at(400));
    expect(ranges(current())).toEqual([[[1, 100, 400]], [[1, 400, 842]]]);
  });

  it('takes back one of two quick marks at a time', async () => {
    const { workspace, current } = await openPapers({ 'scan.pdf': scannedPlan });
    workspace.mark(at(100));
    workspace.mark(at(300));

    void workspace.undoEdit(0);
    expect(ranges(current())).toEqual([[[1, 100, 842]]]);
    void workspace.undoEdit(0);
    expect(current()).toEqual([]);
  });

  it('marks correctly while another paper rebuilds for new settings', async () => {
    const { workspace, current, rebuilds, finishRebuild } = await openPapers({ 'found.pdf': foundPlan, 'other.pdf': foundPlan });
    workspace.setOptions({ ...defaultOptions, workingSpace: 'page' });
    await finishRebuild('found.pdf');

    workspace.mark(at(200));
    workspace.mark(at(300));
    await finishRebuild('other.pdf');
    await finishRebuild('found.pdf');

    expect(ranges(current())).toEqual([[[1, 100, 200]], [[1, 200, 300]], [[1, 300, 500]], [[1, 500, 842]]]);
    expect(rebuilds().map((r) => r.name)).toEqual(['found.pdf', 'other.pdf', 'found.pdf']);
  });

  it('builds last with the edits the current Questions show, and leaves them as they were when the rebuild lands', async () => {
    const { workspace, state, current, rebuilds, finishRebuild } = await openPapers({ 'scan.pdf': scannedPlan });
    workspace.mark(at(100));
    workspace.mark(at(300));
    const shown = state().currentPlan;
    await finishRebuild();
    await finishRebuild();

    expect(state().rows[0].rebuilding).toBe(false);
    expect(rebuilds().at(-1)!.request.edits).toEqual(state().rows[0].edits);
    expect(state().rows[0].item!.plan!.questions).toEqual(current());
    expect(state().currentPlan).toBe(shown);
  });

  it('keeps the last built Worksheet until the rebuild finishes', async () => {
    const { workspace, state } = await openPapers({ 'found.pdf': foundPlan });
    const built = state().rows[0].item;

    workspace.mark(at(200));

    expect(state().rows[0]).toMatchObject({ rebuilding: true, item: built });
  });

  it('marks nothing on a paper with no pages to mark', async () => {
    const { workspace, state, rebuilds } = await openPapers({ 'locked.pdf': { ...okPlan(0), status: 'invalid', invalidReason: 'password' } });

    expect(workspace.mark(at(100))).toBe(false);
    expect(workspace.previewMark(at(100))).toBeNull();
    expect(state().currentPlan).toBeNull();
    expect(rebuilds()).toEqual([]);
  });
});

describe('Workspace: what a mark would end and start', () => {
  const nothing = { ends: null, starts: null };

  it('starts the first Question with nothing to end, then names the Question each later mark ends', async () => {
    const { workspace } = await openPapers({ 'scan.pdf': scannedPlan });
    expect(workspace.previewMark(at(300))).toMatchObject({ makes: 'question', ends: null, starts: 'Question 1' });

    workspace.mark(at(300));

    expect(workspace.previewMark(at(500))).toMatchObject({ makes: 'question', ends: 'Question 1', starts: 'Question 2' });
    expect(workspace.previewMark(at(100))).toMatchObject({ makes: 'question', ends: null, starts: 'Question 1' });
    expect(workspace.previewMark(at(300))).toMatchObject({ makes: 'question', ...nothing });
  });

  it('names a cut through a found Question the way a split names it', async () => {
    const { workspace, state } = await openPapers({ 'found.pdf': foundPlan });

    expect(workspace.previewMark(at(200))).toMatchObject({ makes: 'question', ends: 'Question 1', starts: 'Question 1(a)' });
    expect(state().canUndoEdit).toBe(false);
  });

  it('ends one Sub-part and starts the next inside the selected hand-marked Question only', async () => {
    const { workspace, current } = await openPapers({ 'scan.pdf': scannedPlan });
    workspace.mark(at(100));
    workspace.mark(at(600));
    workspace.selectQuestion(current()[0].id);

    expect(workspace.previewMark(at(300))).toMatchObject({ makes: 'sub-part', ends: '(a)', starts: '(b)' });
    expect(workspace.previewMark(at(700))).toMatchObject({ makes: 'question', ends: 'Question 2', starts: 'Question 3' });
    workspace.mark(at(300));
    expect(workspace.previewMark(at(300))).toMatchObject({ makes: 'sub-part', ...nothing });
  });
});

describe('Workspace: moving and stepping edges while the paper rebuilds', () => {
  type Opened = Awaited<ReturnType<typeof openPapers>>;
  type Change = (workspace: Opened['workspace']) => unknown;

  async function afterEach(plan: Plan, changes: Change[], waitForRebuilds: boolean) {
    const opened = await openPapers({ 'paper.pdf': plan });
    for (const change of changes) {
      change(opened.workspace);
      if (waitForRebuilds && opened.state().rows[0].rebuilding) await opened.finishRebuild();
    }
    return opened.current();
  }

  async function quickly(plan: Plan, ...changes: Change[]) {
    const quick = await afterEach(plan, changes, false);
    expect(quick).toEqual(await afterEach(plan, changes, true));
    return ranges(quick);
  }

  const move = (id: string, edge: 'start' | 'end', top: number): Change => (workspace) => workspace.moveEdge({ id, edge, to: at(top) });

  const step = (id: string, edge: 'start' | 'end', direction: 'earlier' | 'later'): Change => (workspace) => workspace.stepEdge({ id, edge, direction });
  const mark = (top: number): Change => (workspace) => workspace.mark(at(top));

  it('moves one edge twice, each time from where it is', async () => {
    expect(await quickly(printedPlan, move('d1', 'end', 130), move('d1', 'end', 312))).toEqual([[[1, 100, 312]], [[1, 312, 346]], [[1, 500, 546]]]);
  });

  it('moves two edges of one Question', async () => {
    expect(await quickly(printedPlan, move('d1', 'end', 330), move('d3', 'start', 530))).toEqual([[[1, 100, 316]], [[1, 330, 516]], [[1, 530, 546]]]);
  });

  it('moves an edge of a Question just marked', async () => {
    expect(await quickly(scannedPlan, mark(100), mark(300), move('e1', 'end', 400))).toEqual([[[1, 100, 400]], [[1, 400, 842]]]);
  });

  it('steps an edge one block for every press, and stops offering a step once the edge can go no further', async () => {
    expect(await quickly(printedPlan, step('d1', 'end', 'earlier'), step('d1', 'end', 'earlier'))).toEqual([[[1, 100, 116]], [[1, 130, 346]], [[1, 500, 546]]]);

    const { workspace, state } = await openPapers({ 'paper.pdf': printedPlan });
    const earlier = { id: 'd1', edge: 'end', direction: 'earlier' } as const;
    workspace.stepEdge(earlier);
    expect(workspace.canStep(earlier)).toBe(true);
    workspace.stepEdge(earlier);
    expect(workspace.canStep(earlier)).toBe(false);
    expect(workspace.canStep({ ...earlier, direction: 'later' })).toBe(true);
    const { edits } = state().rows[0];
    expect(workspace.stepEdge(earlier)).toBeNull();
    expect(state().rows[0].edits).toBe(edits);
  });

  it('refuses a move past the other edge as it is now, with no edits, Undo step or rebuild', async () => {
    const { workspace, state, rebuilds, finishRebuild } = await openPapers({ 'paper.pdf': printedPlan });
    expect(workspace.moveEdge({ id: 'd1', edge: 'end', to: at(50) })).toBeNull();
    expect(state()).toMatchObject({ canUndoEdit: false, hasEdits: false });
    expect(rebuilds()).toEqual([]);

    workspace.moveEdge({ id: 'd1', edge: 'end', to: at(330) });
    expect(workspace.moveEdge({ id: 'd3', edge: 'start', to: at(320) })).toBeNull();
    await finishRebuild();
    expect(rebuilds()).toHaveLength(1);
    void workspace.undoEdit(0);
    expect(state().canUndoEdit).toBe(false);
  });

  it('refuses a move that leaves the Questions as they are, with no Undo step or rebuild', async () => {
    const { workspace, state, rebuilds } = await openPapers({ 'paper.pdf': planWithMoreBelow });
    const endInBlank = { id: 'd3', edge: 'end', to: at(600) } as const;

    expect(workspace.previewMove(endInBlank)).toBeNull();
    expect(workspace.moveEdge(endInBlank)).toBeNull();
    expect(workspace.moveEdge({ id: 'd2', edge: 'start', to: at(300) })).toBeNull();
    expect(state()).toMatchObject({ canUndoEdit: false, hasEdits: false });
    expect(rebuilds()).toEqual([]);
  });

  it('refuses and disables a step that leaves the Questions as they are', async () => {
    const bandCutsLine: PlanLayout = { ...onePageLayout, printed: [[{ top: 90, bottom: 120 }, { top: 300, bottom: 312 }]], bands: [{ top: 100, bottom: 842 }] };
    const only = [foundQuestion(1, 100, 316)];
    const { workspace, state, rebuilds } = await openPapers({ 'paper.pdf': { ...okPlan(1), layout: bandCutsLine, questions: only, detected: only } });
    const earlier = { id: 'd1', edge: 'start', direction: 'earlier' } as const;

    expect(workspace.canStep(earlier)).toBe(false);
    expect(workspace.stepEdge(earlier)).toBeNull();
    expect(state().canUndoEdit).toBe(false);
    expect(rebuilds()).toEqual([]);
  });

  it('names the Questions a move removes before and after it, leaving out those already removed', async () => {
    const { workspace, state } = await openPapers({ 'paper.pdf': printedPlan });
    const endAt = (top: number) => ({ id: 'd1', edge: 'end', to: at(top) }) as const;

    expect(workspace.previewMove(endAt(320))).toMatchObject({ removed: [] });
    expect(workspace.previewMove(endAt(510))).toMatchObject({ removed: ['Question 2'] });
    expect(workspace.previewMove(endAt(50))).toBeNull();
    expect(state().canUndoEdit).toBe(false);

    expect(workspace.moveEdge(endAt(510))).toMatchObject({ removed: ['Question 2'] });
    expect(workspace.previewMove(endAt(842))).toMatchObject({ removed: ['Question 3'] });
    expect(workspace.stepEdge({ id: 'd1', edge: 'end', direction: 'later' })).toMatchObject({ removed: [] });
  });

  it('takes back one of two quick moves at a time', async () => {
    const { workspace, current } = await openPapers({ 'paper.pdf': printedPlan });
    workspace.moveEdge({ id: 'd1', edge: 'end', to: at(330) });
    workspace.moveEdge({ id: 'd3', edge: 'start', to: at(530) });

    void workspace.undoEdit(0);
    expect(ranges(current())).toEqual([[[1, 100, 316]], [[1, 330, 346]], [[1, 500, 546]]]);
    void workspace.undoEdit(0);
    expect(current()).toEqual(printedQuestions);
  });
});

describe('Workspace: nudging an edge with the arrow keys', () => {
  const LINE = 8;
  const pressing = ({ workspace, state, finishRebuild }: Awaited<ReturnType<typeof openPapers>>, id: string, edge: 'start' | 'end', pageHeights = [842]) => {
    const press = (presses: number) => {
      for (let i = 0; i < Math.abs(presses); i++) workspace.nudgeEdge({ id, edge, by: Math.sign(presses) * LINE, pageHeights });
    };
    return {
      press,
      async pressSlowly(presses: number) {
        for (let i = 0; i < Math.abs(presses); i++) {
          press(Math.sign(presses));
          if (state().rows[0].rebuilding) await finishRebuild();
        }
      },
      shownAt: () => state().placedEdges.find((placed) => placed.id === id && placed.edge === edge)?.to,
    };
  };

  it.each(['quickly', 'slowly'])('adds up presses made %s across the blank space below a Question, both ways', async (pace) => {
    const opened = await openPapers({ 'paper.pdf': printedPlan });
    const { press, pressSlowly, shownAt } = pressing(opened, 'd1', 'end');
    const go = pace === 'slowly' ? pressSlowly : press;

    await go(4);
    expect(shownAt()).toEqual(at(248));
    expect(ranges(opened.current())).toEqual([[[1, 100, 216]], [[1, 248, 346]], [[1, 500, 546]]]);

    await go(-2);
    expect(shownAt()).toEqual(at(232));
    expect(ranges(opened.current())[1]).toEqual([[1, 232, 346]]);
  });

  it('moves a start from where it is, both ways', async () => {
    const opened = await openPapers({ 'paper.pdf': printedPlan });
    const { press } = pressing(opened, 'd2', 'start');

    press(-3);
    expect(ranges(opened.current())[1]).toEqual([[1, 276, 346]]);
    press(1);
    expect(ranges(opened.current())[1]).toEqual([[1, 284, 346]]);
  });

  it('takes the last Question’s end across blank space to the content below it, with one Undo step once it gets there', async () => {
    const opened = await openPapers({ 'paper.pdf': planWithMoreBelow });
    const { press, shownAt } = pressing(opened, 'd3', 'end');

    press(19);
    expect(shownAt()).toEqual(at(698));
    expect(ranges(opened.current())[2]).toEqual([[1, 500, 546]]);
    expect(opened.state()).toMatchObject({ canUndoEdit: false, hasEdits: false });
    expect(opened.rebuilds()).toEqual([]);

    press(1);
    expect(ranges(opened.current())[2]).toEqual([[1, 500, 706]]);
    void opened.workspace.undoEdit(0);
    expect(ranges(opened.current())[2]).toEqual([[1, 500, 546]]);
    expect(opened.state().canUndoEdit).toBe(false);
  });

  it('takes a start back over a page’s margins to the page before', async () => {
    const twoPages: PlanLayout = { pageSize: [595, 842], printed: [[{ top: 100, bottom: 712 }], [{ top: 60, bottom: 72 }]], bands: [{ top: 0, bottom: 800 }, { top: 60, bottom: 842 }] };
    const questions = [foundQuestion(1, 100, 716), { ...foundQuestion(2, 60, 76), regions: [{ page: 2, top: 60, bottom: 76 }] }];
    const opened = await openPapers({ 'paper.pdf': { ...okPlan(2), pageCount: 2, layout: twoPages, questions, detected: questions } });
    const { press } = pressing(opened, 'd2', 'start', [842, 842]);

    press(-12);
    expect(ranges(opened.current())[1]).toEqual([[2, 60, 76]]);
    press(-1);
    expect(ranges(opened.current())[1]).toEqual([[1, 798, 800], [2, 60, 76]]);
  });

  it('carries on from where the edge was after another edge moves, a visit to another Question, and Undo', async () => {
    const opened = await openPapers({ 'paper.pdf': printedPlan });
    const { press, shownAt } = pressing(opened, 'd1', 'end');
    press(3);
    opened.workspace.moveEdge({ id: 'd3', edge: 'start', to: at(530) });
    opened.workspace.selectQuestion('d3');
    opened.workspace.selectQuestion('d1');
    press(1);
    expect(shownAt()).toEqual(at(248));

    void opened.workspace.undoEdit(0);
    expect(shownAt()).toEqual(at(240));
    press(-1);
    expect(shownAt()).toEqual(at(232));
  });

  it('forgets where an edge was nudged to once something else moves it', async () => {
    const opened = await openPapers({ 'paper.pdf': printedPlan });
    const { press, shownAt } = pressing(opened, 'd1', 'end');
    press(3);
    opened.workspace.moveEdge({ id: 'd2', edge: 'start', to: at(280) });

    expect(shownAt()).toBeUndefined();
  });

  it('stays where it is when the next press would pass the Question’s other edge', async () => {
    const opened = await openPapers({ 'paper.pdf': printedPlan });
    const { press, shownAt } = pressing(opened, 'd3', 'end');
    press(-9);

    expect(shownAt()).toEqual(at(506));
    expect(ranges(opened.current())[2]).toEqual([[1, 500, 506]]);
  });

  it('removes the next Question once the presses pass it', async () => {
    const { workspace } = await openPapers({ 'paper.pdf': printedPlan });

    expect(workspace.nudgeEdge({ id: 'd1', edge: 'end', by: 80, pageHeights: [842] })).toMatchObject({ removed: [] });
    expect(workspace.nudgeEdge({ id: 'd1', edge: 'end', by: 80, pageHeights: [842] })).toMatchObject({ removed: ['Question 2'] });
  });
});

describe('Workspace: turning a skipped label match into a Question', () => {
  const skipped = (top: number): RejectedCandidate => ({ number: '7', labelText: 'Question 7', lineText: 'Question 7', page: 1, top, reason: 'out-of-sequence' });

  it('ends the Question just marked above it and selects the new one, before the rebuild finishes', async () => {
    const { workspace, state, current } = await openPapers({ 'scan.pdf': scannedPlan });

    workspace.mark(at(100));
    expect(workspace.promote(skipped(300))).toBe(true);

    expect(current().map((q) => q.labelText)).toEqual(['Question 1', 'Question 7']);
    expect(ranges(current())).toEqual([[[1, 100, 300]], [[1, 300, 842]]]);
    expect(state().selection.question).toBe(current()[1].id);
  });

  it('ends at the Question just marked below it', async () => {
    const { workspace, current } = await openPapers({ 'scan.pdf': scannedPlan });

    workspace.mark(at(500));
    workspace.promote(skipped(300));

    expect(ranges(current())).toEqual([[[1, 300, 500]], [[1, 500, 842]]]);
  });

  it('refuses a match where a Question already starts, with no Undo step or rebuild, and keeps the selection', async () => {
    const { workspace, state, rebuilds, finishRebuild } = await openPapers({ 'found.pdf': foundPlan });
    workspace.selectQuestion('d2');
    expect(workspace.promote(skipped(100))).toBe(false);
    expect(state()).toMatchObject({ canUndoEdit: false, hasEdits: false, selection: { question: 'd2' } });
    expect(rebuilds()).toEqual([]);

    workspace.promote(skipped(300));
    workspace.selectQuestion('d2');
    expect(workspace.promote(skipped(300))).toBe(false);
    expect(state().selection.question).toBe('d2');
    await finishRebuild();
    expect(rebuilds()).toHaveLength(1);
    void workspace.undoEdit(0);
    expect(state().canUndoEdit).toBe(false);
  });
});

describe('Workspace: renaming while the paper rebuilds', () => {
  const names = (questions: readonly PlannedQuestion[]) => questions.map((q) => [q.number, q.labelText]);

  it('renames a Question straight after it is marked, and counts the unnamed ones afresh', async () => {
    const { workspace, current } = await openPapers({ 'scan.pdf': scannedPlan });
    workspace.mark(at(100));
    workspace.mark(at(300));

    expect(workspace.rename('e2', ' Section B3 ')).toBe(true);

    expect(names(current())).toEqual([['1', 'Question 1'], ['3', 'Section B3']]);
    expect(ranges(current())).toEqual([[[1, 100, 300]], [[1, 300, 842]]]);
  });

  it('refuses a name that changes nothing, with no Undo step or rebuild', async () => {
    const { workspace, state, rebuilds, finishRebuild } = await openPapers({ 'scan.pdf': scannedPlan });
    workspace.mark(at(100));
    await finishRebuild();

    expect(['Question 1', ' Question 1 ', ''].map((name) => workspace.rename('e1', name))).toEqual([false, false, false]);
    expect(rebuilds()).toHaveLength(1);
    void workspace.undoEdit(0);
    expect(state().canUndoEdit).toBe(false);
  });

  it('refuses to rename a Question Margin found', async () => {
    const { workspace, state } = await openPapers({ 'found.pdf': foundPlan });

    expect(workspace.rename('d1', 'Question 9')).toBe(false);
    expect(state().canUndoEdit).toBe(false);
  });
});

describe('Workspace: “Not a question”, Split and Merge while the paper rebuilds', () => {
  const withSubParts: PlannedQuestion = {
    ...foundQuestions[0],
    kind: 'structured',
    subParts: [100, 200, 300].map((top, k) => ({ label: `(${'abc'[k]})`, page: 1, top, regions: [{ page: 1, top, bottom: top + 100 }], split: k === 1 })),
  };
  const structured = [withSubParts, foundQuestions[1]];
  const structuredPlan: Plan = { ...foundPlan, questions: structured, detected: structured };
  const discarded = (questions: readonly PlannedQuestion[]) => questions.map((q) => q.discarded);
  const splits = ([question]: readonly PlannedQuestion[]) => question.subParts.map((s) => s.split);

  it('keeps every change whose rebuild hasn’t finished, and Undo takes back one at a time', async () => {
    const { workspace, current } = await openPapers({ 'parts.pdf': structuredPlan });

    workspace.mark(at(600));
    expect(workspace.changeQuestion('d2', { discarded: true })).toBe(true);
    workspace.changeQuestion('d1', { subPartSplits: { 1: true, 2: true } });
    workspace.changeQuestion('d1', { subPartSplits: { 1: false } });
    expect(ranges(current())).toEqual([[[1, 100, 500]], [[1, 500, 600]], [[1, 600, 842]]]);
    expect([discarded(current()), splits(current())]).toEqual([[false, true, false], [false, false, true]]);

    workspace.changeQuestion('d2', { discarded: false });
    expect([discarded(current()), splits(current())]).toEqual([[false, false, false], [false, false, true]]);

    void workspace.undoEdit(0);
    void workspace.undoEdit(0);
    expect([discarded(current()), splits(current())]).toEqual([[false, true, false], [false, true, true]]);
  });

  it('builds last with every change', async () => {
    const { workspace, state, rebuilds, finishRebuild } = await openPapers({ 'parts.pdf': structuredPlan });
    workspace.changeQuestion('d2', { discarded: true });
    workspace.changeQuestion('d1', { subPartSplits: { 1: false, 2: false } });
    await finishRebuild();
    await finishRebuild();

    expect(state().rows[0].rebuilding).toBe(false);
    expect(rebuilds().at(-1)!.request.edits).toEqual({ questions: { d2: { discarded: true }, d1: { subPartSplits: { 1: false } } } });
  });

  it('refuses a change that changes nothing, with no Undo step or rebuild', async () => {
    const { workspace, state, rebuilds } = await openPapers({ 'parts.pdf': structuredPlan });

    expect(workspace.changeQuestion('d1', { discarded: false })).toBe(false);
    expect(workspace.changeQuestion('d1', { subPartSplits: { 1: true } })).toBe(false);
    expect(workspace.changeQuestion('e9', { discarded: true })).toBe(false);

    expect(state()).toMatchObject({ canUndoEdit: false, hasEdits: false });
    expect(rebuilds()).toEqual([]);
  });
});
