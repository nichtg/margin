import { describe, expect, it } from 'vitest';
import type { Plan, PlanLayout, PlannedQuestion } from '../../src/engine';
import { applyEditorEdits } from '../../src/engine/editorEdits';
import { gatedBuild, okPlan, paper, workspaceWith } from '../support/gatedBuild';
import { defaultOptions } from '../support/ruleSets';

const scanLayout: PlanLayout = { pageSize: [595, 842], printed: [[{ top: 0, bottom: 842 }]], bands: [{ top: 0, bottom: 842 }] };
const scannedPlan: Plan = { ...okPlan(0), status: 'unreadable', layout: scanLayout };

const foundQuestion = (number: number, top: number, bottom: number): PlannedQuestion => ({
  ...okPlan(number).questions[number - 1],
  regions: [{ page: 1, top, bottom }],
});
const foundQuestions = [foundQuestion(1, 100, 500), foundQuestion(2, 500, 842)];
const foundPlan: Plan = { ...okPlan(), layout: scanLayout, questions: foundQuestions, detected: foundQuestions };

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
    const headed: PlanLayout = { ...scanLayout, printed: [[{ top: 90, bottom: 700 }]], bands: [{ top: 60, bottom: 842 }] };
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
