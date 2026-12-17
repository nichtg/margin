import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuildRequest, BuildResult, Plan } from '../../src/engine';
import { FAILURES, MESSAGE_MS, ROW_STATUSES, Workspace, type WorkspaceState } from '../../src/workspace';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const paper = (name: string, size = 10) => ({
  name,
  size,
  arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer,
});

const okPlan = (count = 2): Plan => {
  const questions = Array.from({ length: count }, (_, i) => ({
    id: `d${i + 1}`,
    number: String(i + 1),
    labelText: `Question ${i + 1}`,
    regions: [],
    kind: 'plain' as const,
    subParts: [],
    discarded: false,
  }));
  return {
    status: 'ok',
    pageCount: 1,
    ignoreZones: { mode: 'auto', zones: [] },
    frontMatter: null,
    endMarker: null,
    questions,
    detected: questions,
    rejectedCandidates: [],
    nearMisses: [],
    warnings: [],
  };
};

function gatedBuild() {
  const waiting = new Map<string, { resolve: (r: BuildResult) => void; reject: (e: Error) => void }[]>();
  const requests: { name: string; request: BuildRequest }[] = [];
  const build = (bytes: Uint8Array, request: BuildRequest) =>
    new Promise<BuildResult>((resolve, reject) => {
      const name = new TextDecoder().decode(bytes);
      requests.push({ name, request });
      waiting.set(name, [...(waiting.get(name) ?? []), { resolve, reject }]);
    });
  const settle = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
  };
  return {
    build,
    requests,
    async finish(name: string, result: BuildResult = { plan: okPlan(), worksheetPdf: new TextEncoder().encode(`worksheet ${name}`) }) {
      await settle();
      waiting.get(name)!.shift()!.resolve(result);
      await settle();
    },
    async fail(name: string, message: string) {
      await settle();
      waiting.get(name)!.shift()!.reject(new Error(message));
      await settle();
    },
  };
}

function workspaceWith(build: ReturnType<typeof gatedBuild>) {
  const saved: { name: string; type: string; bytes: Uint8Array }[] = [];
  const workspace = new Workspace({
    build: build.build,
    save: (file) => saved.push(file),
    ruleSet: questionNRuleSet,
    options: defaultOptions,
  });
  let state!: WorkspaceState;
  workspace.subscribe((s) => (state = s));
  return { workspace, saved, current: () => state };
}

describe('Workspace: progress', () => {
  it('starts on the set-up card with nothing to download', () => {
    const { current } = workspaceWith(gatedBuild());

    expect(current().screen).toBe('setup');
    expect(current().rows).toEqual([]);
  });

  it('counts papers done out of the batch while it works, and stays on the set-up card when it finishes', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);

    void workspace.add([paper('a.pdf'), paper('b.pdf')]);
    expect(current().screen).toBe('setup');
    expect(current().progress).toEqual({ done: 0, total: 2 });
    expect(current().rows.map((r) => r.status)).toEqual(['working', 'waiting']);

    await gate.finish('a.pdf');
    expect(current().progress).toEqual({ done: 1, total: 2 });
    expect(current().rows.map((r) => r.status)).toEqual(['ready', 'working']);

    await gate.finish('b.pdf');
    expect(current().progress).toBeNull();
    expect(current().screen).toBe('setup');
    expect(current().selection.paper).toBeNull();
  });

  it('moves to the editor only when a paper is opened', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await running;

    workspace.open(1);

    expect(current().screen).toBe('workspace');
    expect(current().selection.paper).toBe(1);
  });

  it('reads "Finding questions" for a paper waiting its turn and for the one being worked on, with no page count', () => {
    const { workspace, current } = workspaceWith(gatedBuild());

    void workspace.add([paper('a.pdf'), paper('b.pdf')]);

    expect(current().rows.map((r) => [ROW_STATUSES[r.status].label, r.note])).toEqual([
      ['Finding questions', 'Finding questions'],
      ['Finding questions', 'Finding questions'],
    ]);
    expect(current().counts).toEqual({ ready: 0, finding: 2, 'needs-check': 0, 'cant-open': 0 });
    expect(current().groups.map((g) => g.heading)).toEqual(['Finding questions']);
  });
});

describe('Workspace: cancel and opening a paper early', () => {
  it('cancel stops the batch, drops it and goes back to the set-up card', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');

    workspace.cancel();
    await gate.finish('b.pdf');
    await running;

    expect(current().screen).toBe('setup');
    expect(current().rows).toEqual([]);
    expect(current().progress).toBeNull();
    expect(gate.requests.map((r) => r.name)).toEqual(['a.pdf', 'b.pdf']);
  });

  it('opens a finished paper while the rest keep working, and stays on it when the batch ends', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('b.pdf'), paper('c.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');

    workspace.open(1);
    expect(current().screen).toBe('workspace');
    expect(current().selection.paper).toBe(1);
    expect(current().progress).toEqual({ done: 2, total: 3 });

    await gate.finish('c.pdf');
    await running;
    expect(current().selection.paper).toBe(1);
    expect(current().rows.map((r) => r.status)).toEqual(['ready', 'ready', 'ready']);
  });

  it('does not open a paper that is still waiting', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    void workspace.add([paper('a.pdf'), paper('b.pdf')]);

    workspace.open(1);

    expect(current().screen).toBe('setup');
    expect(current().selection.paper).toBeNull();
  });
});

describe('Workspace: selection', () => {
  it('selects a question and the view, and opening another paper clears the question', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await running;
    workspace.open(0);

    workspace.selectQuestion('2');
    workspace.showView('source');
    expect(current().selection).toEqual({ paper: 0, question: '2', view: 'source' });

    workspace.open(1);
    expect(current().selection).toEqual({ paper: 1, question: null, view: 'worksheet' });
  });
});

describe('Workspace: statuses and counts', () => {
  const plan = (status: Plan['status'], invalidReason?: Plan['invalidReason']): Plan => ({ ...okPlan(0), status, invalidReason });

  it('sorts finished papers into ready, needs a check and can’t open, with a warning as the reason for a check', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add(['ok', 'warned', 'scan', 'none', 'locked', 'torn', 'text', 'crash'].map((n) => paper(`${n}.pdf`)));
    await gate.finish('ok.pdf');
    await gate.finish('warned.pdf', {
      plan: { ...okPlan(3), warnings: [{ kind: 'two-column', pages: [1], message: 'Two columns' }] },
      worksheetPdf: new Uint8Array([1]),
    });
    await gate.finish('scan.pdf', { plan: plan('unreadable'), worksheetPdf: null });
    await gate.finish('none.pdf', { plan: plan('no-questions'), worksheetPdf: null });
    await gate.finish('locked.pdf', { plan: plan('invalid', 'password'), worksheetPdf: null });
    await gate.finish('torn.pdf', { plan: plan('invalid', 'damaged'), worksheetPdf: null });
    await gate.finish('text.pdf', { plan: plan('invalid', 'not-pdf'), worksheetPdf: null });
    await gate.fail('crash.pdf', 'worker crashed');
    await running;

    expect(current().rows.map((r) => [r.status, r.failure, r.note])).toEqual([
      ['ready', null, '2 questions'],
      ['worksheet-needs-check', null, 'Two columns'],
      ['needs-check', 'unreadable', 'No text Margin can read.'],
      ['needs-check', 'no-questions', 'No questions found'],
      ['cant-open', 'password', 'Password-protected'],
      ['cant-open', 'damaged', 'File is damaged'],
      ['cant-open', 'not-pdf', 'Not a PDF'],
      ['cant-open', 'unknown', 'Margin can’t open this file'],
    ]);
    expect(current().rows.map((r) => ROW_STATUSES[r.status].label)).toEqual([
      'Ready',
      'Needs a check',
      'Needs a check',
      'Needs a check',
      'Can’t open',
      'Can’t open',
      'Can’t open',
      'Can’t open',
    ]);
    expect(current().counts).toEqual({ ready: 1, finding: 0, 'needs-check': 3, 'cant-open': 4 });
  });

  it('tells a student to mark the questions of an Unreadable PDF by hand', () => {
    expect(`${FAILURES.unreadable.reason} ${FAILURES.unreadable.fix}`).toBe('No text Margin can read. Mark the questions by hand.');
  });
});

describe('Workspace: grouping', () => {
  it('lists papers that need a check first, then files Margin can’t open, then ready ones, each in batch order', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add(['a', 'scan', 'b', 'locked', 'none'].map((n) => paper(`${n}.pdf`)));
    await gate.finish('a.pdf');
    await gate.finish('scan.pdf', { plan: { ...okPlan(0), status: 'unreadable' }, worksheetPdf: null });
    await gate.finish('b.pdf');
    await gate.finish('locked.pdf', { plan: { ...okPlan(0), status: 'invalid', invalidReason: 'password' }, worksheetPdf: null });
    await gate.finish('none.pdf', { plan: { ...okPlan(0), status: 'no-questions' }, worksheetPdf: null });
    await running;

    const names = current().groups.map((g) => [g.heading, g.rows.map((i) => current().rows[i].name)]);
    expect(names).toEqual([
      ['Needs a check', ['scan.pdf', 'none.pdf']],
      ['Can’t open', ['locked.pdf']],
      ['Ready', ['a.pdf', 'b.pdf']],
    ]);
  });

  it('keeps papers still in the batch’s queue in a group of their own, after the finished ones', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    void workspace.add([paper('a.pdf'), paper('b.pdf'), paper('c.pdf')]);
    await gate.finish('a.pdf');

    expect(current().groups.map((g) => [g.heading, g.rows])).toEqual([
      ['Ready', [0]],
      ['Finding questions', [1, 2]],
    ]);
  });
});

describe('Workspace: remove from batch and undo', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  async function finishedBatch(names: string[]) {
    const gate = gatedBuild();
    const setup = workspaceWith(gate);
    const running = setup.workspace.add(names.map((n) => paper(n)));
    for (const name of names) {
      await gate.finish(name, name.startsWith('locked') ? { plan: { ...okPlan(0), status: 'invalid', invalidReason: 'password' }, worksheetPdf: null } : undefined);
    }
    await running;
    return { ...setup, gate };
  }

  it('takes the paper off the list and the counts, opens the next paper in the list, and offers Undo', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'locked.pdf', 'c.pdf', 'locked too.pdf']);
    workspace.open(1);

    workspace.remove(1);

    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf', 'c.pdf', 'locked too.pdf']);
    expect(current().counts).toEqual({ ready: 2, finding: 0, 'needs-check': 0, 'cant-open': 1 });
    expect(current().removed).toEqual({ name: 'locked.pdf' });
    expect(current().rows[current().selection.paper!].name).toBe('locked too.pdf');
  });

  it('opens the paper above when the last one in the list is removed', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'locked.pdf', 'c.pdf']);
    workspace.open(2);

    workspace.remove(2);

    expect(current().rows[current().selection.paper!].name).toBe('a.pdf');
  });

  it('keeps the open paper open when another one is removed', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'b.pdf', 'c.pdf']);
    workspace.open(2);

    workspace.remove(0);

    expect(current().rows[current().selection.paper!].name).toBe('c.pdf');
  });

  it('Undo in the editor puts the paper back where it was and opens it', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'locked.pdf', 'c.pdf']);
    workspace.open(1);
    workspace.remove(1);
    vi.advanceTimersByTime(5000);

    workspace.undo();

    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf', 'locked.pdf', 'c.pdf']);
    expect(current().rows[1].note).toBe('Password-protected');
    expect(current().counts['cant-open']).toBe(1);
    expect(current().selection.paper).toBe(1);
    expect(current().removed).toBeNull();
  });

  it('Undo on the set-up card puts the paper back and stays on the card', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'locked.pdf', 'c.pdf']);
    workspace.remove(1);
    expect(current().screen).toBe('setup');

    workspace.undo();

    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf', 'locked.pdf', 'c.pdf']);
    expect(current().screen).toBe('setup');
    expect(current().selection.paper).toBeNull();
  });

  it('forgets the paper about 6 seconds after removing it, so Undo then does nothing', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'b.pdf']);
    workspace.remove(0);

    vi.advanceTimersByTime(6000);
    expect(current().removed).toBeNull();
    workspace.undo();

    expect(current().rows.map((r) => r.name)).toEqual(['b.pdf']);
  });

  it('holds Undo while the student hovers or focuses it, then gives the rest of the time back', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'b.pdf']);
    workspace.remove(0);
    vi.advanceTimersByTime(4000);

    workspace.pauseUndo();
    vi.advanceTimersByTime(20000);
    expect(current().removed).toEqual({ name: 'a.pdf' });

    workspace.resumeUndo();
    vi.advanceTimersByTime(1900);
    expect(current().removed).toEqual({ name: 'a.pdf' });
    vi.advanceTimersByTime(100);
    expect(current().removed).toBeNull();
  });

  it('Undo brings several removed papers back one at a time, last first, each where it was', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf']);
    workspace.remove(1);
    workspace.remove(2);
    workspace.remove(0);
    expect(current().rows.map((r) => r.name)).toEqual(['c.pdf']);
    expect(current().removed).toEqual({ name: 'a.pdf' });

    workspace.undo();
    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf', 'c.pdf']);
    expect(current().removed).toEqual({ name: 'd.pdf' });

    workspace.undo();
    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf', 'c.pdf', 'd.pdf']);
    expect(current().removed).toEqual({ name: 'b.pdf' });

    workspace.undo();
    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf']);
    expect(current().removed).toBeNull();
  });

  it('times Undo from the latest removal, and forgets every removed paper when it runs out', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'b.pdf', 'c.pdf']);
    workspace.remove(0);
    vi.advanceTimersByTime(4000);
    workspace.remove(0);

    vi.advanceTimersByTime(5900);
    expect(current().removed).toEqual({ name: 'b.pdf' });
    vi.advanceTimersByTime(100);
    expect(current().removed).toBeNull();
    workspace.undo();

    expect(current().rows.map((r) => r.name)).toEqual(['c.pdf']);
  });

  it('removes a paper that can’t open, and Undo brings it back', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'locked.pdf']);

    workspace.remove(1);
    expect(current().counts['cant-open']).toBe(0);
    expect(current().removed).toEqual({ name: 'locked.pdf' });

    workspace.undo();
    expect(current().counts['cant-open']).toBe(1);
  });

  it('removing every paper in the editor goes back to the set-up card, and Undo lists the paper there', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf']);
    workspace.open(0);
    workspace.remove(0);
    expect(current().screen).toBe('setup');

    workspace.undo();

    expect(current().screen).toBe('setup');
    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf']);
    expect(current().download.label).toBe('Download worksheet');
  });

  it('does not remove a paper the batch is still working on', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    void workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');

    workspace.remove(1);

    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf', 'b.pdf']);
    expect(current().removed).toBeNull();
  });
});

describe('Workspace: adding a new copy of a file that can’t open', () => {
  it('builds the new copy afresh in the same row, with the batch’s settings, and keeps it open', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('locked.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('locked.pdf', { plan: { ...okPlan(0), status: 'invalid', invalidReason: 'password' }, worksheetPdf: null });
    await running;
    workspace.open(1);

    const replacing = workspace.replace(1, paper('unlocked.pdf'));
    expect(current().rows[1]).toMatchObject({ name: 'unlocked.pdf', status: 'working', failure: null });
    expect(current().download.disabledReason).toBe('Download waits until the worksheets are rebuilt.');
    await gate.finish('unlocked.pdf');
    await replacing;

    expect(current().rows.map((r) => [r.name, r.status])).toEqual([
      ['a.pdf', 'ready'],
      ['unlocked.pdf', 'ready'],
    ]);
    expect(current().selection.paper).toBe(1);
    expect(current().download.label).toBe('Download 2 worksheets');
    const request = gate.requests.at(-1)!.request;
    expect(request).toMatchObject({ edits: {}, options: { workingSpace: 'half' } });
    expect(request.previousPlan).toBeUndefined();
  });

  it('says so when the new copy can’t open either', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('torn.pdf')]);
    await gate.finish('torn.pdf', { plan: { ...okPlan(0), status: 'invalid', invalidReason: 'damaged' }, worksheetPdf: null });
    await running;

    const replacing = workspace.replace(0, paper('still torn.pdf'));
    await gate.finish('still torn.pdf', { plan: { ...okPlan(0), status: 'invalid', invalidReason: 'damaged' }, worksheetPdf: null });
    await replacing;

    expect(current().rows.map((r) => [r.name, r.note])).toEqual([['still torn.pdf', 'File is damaged']]);
  });
});

describe('Workspace: download plan', () => {
  async function batchOf(results: Record<string, BuildResult | null>, zip?: () => Promise<never>) {
    const gate = gatedBuild();
    const saved: { name: string; type: string; bytes: Uint8Array }[] = [];
    const workspace = new Workspace({
      build: gate.build,
      save: (file) => saved.push(file),
      ruleSet: questionNRuleSet,
      options: defaultOptions,
      zip,
      now: () => new Date(2026, 11, 4),
    });
    const running = workspace.add(Object.keys(results).map((n) => paper(n)));
    for (const [name, result] of Object.entries(results)) await gate.finish(name, result ?? undefined);
    await running;
    return { workspace, saved };
  }
  const notFound: BuildResult = { plan: { ...okPlan(0), status: 'no-questions' }, worksheetPdf: null };
  const locked: BuildResult = { plan: { ...okPlan(0), status: 'invalid', invalidReason: 'password' }, worksheetPdf: null };

  it('is off with nothing to download yet while the batch finds questions', async () => {
    const gate = gatedBuild();
    const { workspace, current, saved } = workspaceWith(gate);
    void workspace.add([paper('a.pdf'), paper('b.pdf')]);

    expect(current().download).toMatchObject({ caption: 'Nothing to download yet.', disabledReason: 'No worksheets to download yet.' });
    await workspace.download();
    expect(saved).toEqual([]);
  });

  it('includes every Ready paper while the others still find questions', async () => {
    const gate = gatedBuild();
    const { workspace, current, saved } = workspaceWith(gate);
    void workspace.add([paper('a.pdf'), paper('b.pdf'), paper('c.pdf')]);
    await gate.finish('a.pdf');
    expect(current().download).toMatchObject({ caption: '1 worksheet as a PDF.', format: 'pdf', disabledReason: null });

    await gate.finish('b.pdf');
    expect(current().download).toMatchObject({ caption: '2 worksheets as a ZIP.', format: 'zip', disabledReason: null });
    await workspace.download();
    expect(saved.map((f) => f.type)).toEqual(['application/zip']);
  });

  it('saves one paper as its own PDF, not a ZIP', async () => {
    const { workspace, saved } = await batchOf({ 'calculus.pdf': null });

    expect(workspace.state.download).toMatchObject({ label: 'Download worksheet', caption: '1 worksheet as a PDF.', format: 'pdf', skipLine: null, disabledReason: null });
    await workspace.download();
    expect(saved.map((f) => [f.name, f.type, new TextDecoder().decode(f.bytes)])).toEqual([
      ['calculus.pdf', 'application/pdf', 'worksheet calculus.pdf'],
    ]);
  });

  it('saves every worksheet of a bigger batch as one ZIP', async () => {
    const { workspace, saved } = await batchOf({ 'a.pdf': null, 'b.pdf': null });

    expect(workspace.state.download).toMatchObject({ label: 'Download 2 worksheets', caption: '2 worksheets as a ZIP.', format: 'zip', skipLine: null });
    await workspace.download();
    expect(saved.map((f) => [f.name, f.type])).toEqual([['margin-worksheets-2026-12-04.zip', 'application/zip']]);
  });

  it('reads "Download N of M" and says in words what it skips', async () => {
    const { workspace } = await batchOf({ 'a.pdf': null, 'b.pdf': null, 'c.pdf': notFound, 'd.pdf': locked });

    expect(workspace.state.download).toMatchObject({
      included: 2,
      total: 4,
      label: 'Download 2 of 4',
      caption: '2 worksheets as a ZIP.',
      skipLine: 'Download skips 1 paper that needs a check, and 1 file Margin can’t open.',
    });
  });

  it('downloads the one worksheet as a PDF when the rest of the batch is skipped', async () => {
    const { workspace, saved } = await batchOf({ 'a.pdf': null, 'c.pdf': notFound });

    expect(workspace.state.download).toMatchObject({ label: 'Download 1 of 2', caption: '1 worksheet as a PDF.', format: 'pdf' });
    await workspace.download();
    expect(saved.map((f) => f.name)).toEqual(['a.pdf']);
  });

  it('has nothing to download when no paper has a worksheet', async () => {
    const { workspace } = await batchOf({ 'c.pdf': notFound });

    expect(workspace.state.download).toMatchObject({ caption: 'Nothing to download yet.', disabledReason: 'No worksheets to download yet.' });
  });

  it('marks a failed ZIP plainly, and Download again retries it', async () => {
    let fail = true;
    const zip = async () => {
      if (fail) throw new Error('out of memory');
      return { fileName: 'margin.zip', bytes: new Uint8Array() } as never;
    };
    const { workspace, saved } = await batchOf({ 'a.pdf': null, 'b.pdf': null }, zip);

    await workspace.download();
    expect(workspace.state.download.failed).toBe(true);
    expect(saved).toEqual([]);

    fail = false;
    await workspace.download();
    expect(workspace.state.download.failed).toBe(false);
    expect(saved.map((f) => f.name)).toEqual(['margin.zip']);
  });

  it('after a failed ZIP, saves each worksheet as its own PDF, skipping papers without one', async () => {
    const zip = async () => {
      throw new Error('out of memory');
    };
    const { workspace, saved } = await batchOf({ 'a.pdf': null, 'c.pdf': notFound, 'b.pdf': null }, zip);
    await workspace.download();

    workspace.downloadSeparately();

    expect(saved.map((f) => [f.name, f.type])).toEqual([
      ['a.pdf', 'application/pdf'],
      ['b.pdf', 'application/pdf'],
    ]);
    expect(workspace.state.download.failed).toBe(false);
  });

  it('saves one worksheet on its own', async () => {
    const { workspace, saved } = await batchOf({ 'a.pdf': null, 'b.pdf': null });

    workspace.downloadOne(1);

    expect(saved.map((f) => [f.name, f.type])).toEqual([['b.pdf', 'application/pdf']]);
  });
});

describe('Workspace: batch limits', () => {
  it('refuses more than 100 files with a plain message, and builds nothing', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);

    await workspace.add(Array.from({ length: 101 }, (_, i) => paper(`p${i}.pdf`)));

    expect(current().refusal).toBe('That’s 101 files. Margin takes up to 100 at once, so add them in smaller batches.');
    expect(current().screen).toBe('setup');
    expect(gate.requests).toEqual([]);
  });

  it('refuses more than 500 MB in total, counting papers already in the batch', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf', 300 * 1024 * 1024)]);
    await gate.finish('a.pdf');
    await running;

    await workspace.add([paper('b.pdf', 250 * 1024 * 1024)]);

    expect(current().refusal).toBe('That’s 550 MB of PDFs. Margin takes up to 500 MB at once, so add them in smaller batches.');
    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf']);
  });
});

describe('Workspace: adding papers and edits', () => {
  it('Add PDFs builds the new papers with the rule set the batch started with', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const first = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await first;

    workspace.setRuleSet({ ...questionNRuleSet, name: 'Other' });
    const second = workspace.add([paper('b.pdf')]);
    expect(current().progress).toEqual({ done: 0, total: 1 });
    await gate.finish('b.pdf');
    await second;

    expect(current().rows.map((r) => r.status)).toEqual(['ready', 'ready']);
    expect(gate.requests.map((r) => r.request.ruleSet.name)).toEqual(['Question N', 'Question N']);
  });

  it('rebuilds a paper from its plan with the student’s edits, and tracks unsaved edits', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;
    expect(current().hasEdits).toBe(false);

    const rebuild = workspace.applyEdits(0, { questions: { d2: { discarded: true } } });
    expect(current().rows[0].rebuilding).toBe(true);
    await gate.finish('a.pdf', { plan: okPlan(1), worksheetPdf: new Uint8Array([2]) });
    await rebuild;

    const request = gate.requests[1].request;
    expect(request.edits).toEqual({ questions: { d2: { discarded: true } } });
    expect(request.previousPlan?.questions).toHaveLength(2);
    expect(current().rows[0]).toMatchObject({ rebuilding: false, note: '1 question' });
    expect(current().hasEdits).toBe(true);
  });
});

describe('Workspace: edits made while a paper rebuilds', () => {
  const discard = (id: string) => ({ questions: { [id]: { discarded: true } } });

  it('leaves the batch’s rebuild count and Download as they were, so only the paper’s preview changes', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await running;
    const before = current();

    void workspace.applyEdits(0, discard('d2'));

    expect(current().rows[0].rebuilding).toBe(true);
    expect(current().rebuilding).toBe(0);
    expect(current().download).toEqual(before.download);
  });

  it('a Download pressed during the rebuild waits for it and saves the rebuilt worksheet', async () => {
    const gate = gatedBuild();
    const { workspace, saved } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    void workspace.applyEdits(0, discard('d2'));
    const downloading = workspace.download();
    expect(saved).toEqual([]);
    await gate.finish('a.pdf', { plan: okPlan(1), worksheetPdf: new Uint8Array([2]) });
    await downloading;

    expect(saved.map((f) => [...f.bytes])).toEqual([[2]]);
  });

  it('still counts the paper as rebuilding when a settings change joins the edit', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    void workspace.applyEdits(0, discard('d2'));
    workspace.setOptions({ ...defaultOptions, workingSpace: 'page' });

    expect(current().rebuilding).toBe(1);
    expect(current().download.disabledReason).toBe('Download waits until the worksheets are rebuilt.');
    await gate.finish('a.pdf');
    await gate.finish('a.pdf');
    expect(current().rebuilding).toBe(0);
  });

  it('keeps a second edit made during the first one’s rebuild, then builds again with the newest edits', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf', { plan: okPlan(3), worksheetPdf: new Uint8Array([1]) });
    await running;

    void workspace.applyEdits(0, discard('d1'));
    const both = { questions: { d1: { discarded: true }, d2: { discarded: true } } };
    void workspace.applyEdits(0, both);
    expect(current().rows[0].edits).toEqual(both);
    await gate.finish('a.pdf');
    expect(current().rows[0].rebuilding).toBe(true);
    await gate.finish('a.pdf');

    expect(gate.requests.slice(1).map((r) => r.request.edits)).toEqual([discard('d1'), both]);
    expect(current().rows[0]).toMatchObject({ rebuilding: false, edits: both });
    expect(current().download.disabledReason).toBeNull();
  });

  it('keeps an edit made while a settings change rebuilds the paper, and builds it with both', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    workspace.setOptions({ ...defaultOptions, workingSpace: 'page' });
    void workspace.applyEdits(0, discard('d2'));
    await gate.finish('a.pdf');
    await gate.finish('a.pdf');

    const last = gate.requests.at(-1)!.request;
    expect([last.options.workingSpace, last.edits]).toEqual(['page', discard('d2')]);
    expect(gate.requests).toHaveLength(3);
    expect(current().rows[0].rebuilding).toBe(false);
    expect(current().hasEdits).toBe(true);
  });

  it('an edit that puts everything back as Margin found it leaves no unsaved edits', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    void workspace.applyEdits(0, discard('d2'));
    expect(current().hasEdits).toBe(true);
    void workspace.applyEdits(0, { questions: {} });
    await gate.finish('a.pdf');
    await gate.finish('a.pdf');

    expect(current().hasEdits).toBe(false);
    expect(current().rows[0].rebuilding).toBe(false);
  });

  it('does not edit a file Margin can’t open', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('locked.pdf')]);
    await gate.finish('locked.pdf', { plan: { ...okPlan(), status: 'invalid', invalidReason: 'password' }, worksheetPdf: null });
    await running;

    await workspace.applyEdits(0, discard('d1'));

    expect(gate.requests).toHaveLength(1);
    expect(current().hasEdits).toBe(false);
  });
});

describe('Workspace: re-run with another rule set', () => {
  const otherRuleSet = { ...questionNRuleSet, name: 'Q N', defaults: { workingSpace: 'full' as const, keepFrontMatter: false } };

  async function finishedBatch(names: string[]) {
    const gate = gatedBuild();
    const ws = workspaceWith(gate);
    const run = ws.workspace.add(names.map((n) => paper(n)));
    for (const name of names) await gate.finish(name);
    await run;
    return { gate, ...ws };
  }

  it('before any drop, just chooses the rule set and its default settings for the batch', () => {
    const { workspace, current } = workspaceWith(gatedBuild());
    workspace.setOptions({ ...defaultOptions, workingSpaceStyle: 'lined' });

    workspace.pickRuleSet(otherRuleSet);

    expect(current().ruleSet).toBe(otherRuleSet);
    expect(current().options).toEqual({ workingSpace: 'full', workingSpaceStyle: 'lined', keepFrontMatter: false });
    expect(current().screen).toBe('setup');
    expect(current().rerun).toBeNull();
  });

  it('on the set-up card, re-runs the whole batch straight away with the new rule set and stays on the card', async () => {
    const { gate, workspace, current } = await finishedBatch(['a.pdf', 'b.pdf']);

    const rerun = workspace.pickRuleSet(otherRuleSet);
    expect(current().ruleSet).toBe(otherRuleSet);
    expect(current().progress).toEqual({ done: 0, total: 2 });
    expect(current().rows.map((r) => r.status)).toEqual(['working', 'waiting']);
    expect(current().download.caption).toBe('Nothing to download yet.');
    await gate.finish('a.pdf', { plan: okPlan(3), worksheetPdf: new Uint8Array([1]) });
    await gate.finish('b.pdf');
    await rerun;

    expect(gate.requests.slice(2).map((r) => [r.name, r.request.ruleSet.name, r.request.options.workingSpace])).toEqual([
      ['a.pdf', 'Q N', 'full'],
      ['b.pdf', 'Q N', 'full'],
    ]);
    expect(current().rows.map((r) => r.note)).toEqual(['3 questions', '2 questions']);
    expect(current().progress).toBeNull();
    expect(current().screen).toBe('setup');
  });

  it('says how many papers run again, and nothing about the settings even when the new rule set’s defaults differ', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf', 'b.pdf']);

    void workspace.pickRuleSet(otherRuleSet);

    expect(current().message).toBe('Running 2 papers again with Q N.');
  });

  it('has no message before any drop, and Dismiss clears it', async () => {
    const empty = workspaceWith(gatedBuild());
    void empty.workspace.pickRuleSet(otherRuleSet);
    expect(empty.current().message).toBeNull();

    const { workspace, current } = await finishedBatch(['a.pdf']);
    void workspace.pickRuleSet(otherRuleSet);
    workspace.dismissMessage();
    expect(current().message).toBeNull();
  });

  it('clears the message by itself after MESSAGE_MS (10 seconds)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const { workspace, current } = await finishedBatch(['a.pdf']);
      void workspace.pickRuleSet(otherRuleSet);

      vi.advanceTimersByTime(MESSAGE_MS - 100);
      expect(current().message).toBe('Running 1 paper again with Q N.');
      vi.advanceTimersByTime(100);
      expect(current().message).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('forgets the message when a new batch starts', async () => {
    const { gate, workspace, current } = await finishedBatch(['a.pdf']);
    const rerun = workspace.pickRuleSet(otherRuleSet);
    await gate.finish('a.pdf');
    await rerun;
    workspace.open(0);
    workspace.remove(0);

    void workspace.add([paper('b.pdf')]);

    expect(current().message).toBeNull();
  });

  it('on the set-up card, never asks first, even with edits', async () => {
    const { gate, workspace, current } = await finishedBatch(['a.pdf']);
    const edit = workspace.applyEdits(0, { questions: { d2: { discarded: true } } });
    await gate.finish('a.pdf');
    await edit;

    void workspace.pickRuleSet(otherRuleSet);

    expect(current().rerun).toBeNull();
    expect(current().ruleSet).toBe(otherRuleSet);
    expect(current().hasEdits).toBe(false);
  });

  it('in the editor without edits, re-runs straight away', async () => {
    const { workspace, current } = await finishedBatch(['a.pdf']);
    workspace.open(0);

    void workspace.pickRuleSet(otherRuleSet);

    expect(current().rerun).toBeNull();
    expect(current().ruleSet).toBe(otherRuleSet);
  });

  it('in the editor with edits, asks first, saying how many papers run again, and Cancel keeps everything', async () => {
    const { gate, workspace, current } = await finishedBatch(['a.pdf', 'b.pdf']);
    workspace.open(1);
    const edit = workspace.applyEdits(1, { questions: { d2: { discarded: true } } });
    await gate.finish('b.pdf');
    await edit;

    workspace.pickRuleSet(otherRuleSet);
    expect(current().rerun).toEqual({ ruleSet: otherRuleSet, papers: 2 });
    expect(current().ruleSet).toBe(questionNRuleSet);
    expect(current().progress).toBeNull();

    workspace.cancelRerun();
    expect(current().rerun).toBeNull();
    expect(current().ruleSet).toBe(questionNRuleSet);
    expect(current().hasEdits).toBe(true);
    expect(gate.requests).toHaveLength(3);
  });

  it('in the editor with edits, re-runs once confirmed and discards the edits', async () => {
    const { gate, workspace, current } = await finishedBatch(['a.pdf']);
    workspace.open(0);
    const edit = workspace.applyEdits(0, { questions: { d2: { discarded: true } } });
    await gate.finish('a.pdf');
    await edit;

    workspace.pickRuleSet(otherRuleSet);
    const rerun = workspace.confirmRerun();
    expect(current().rerun).toBeNull();
    expect(current().hasEdits).toBe(false);
    await gate.finish('a.pdf');
    await rerun;

    const last = gate.requests.at(-1)!.request;
    expect(last).toMatchObject({ ruleSet: otherRuleSet, edits: {} });
    expect(last.previousPlan).toBeUndefined();
    expect(current().rows[0].status).toBe('ready');
  });

  it('re-running while a batch works starts the whole batch again', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    void workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');

    const rerun = workspace.pickRuleSet(otherRuleSet);
    expect(current().progress).toEqual({ done: 0, total: 2 });
    await gate.finish('b.pdf');
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await rerun;

    expect(gate.requests.map((r) => [r.name, r.request.ruleSet.name])).toEqual([
      ['a.pdf', 'Question N'],
      ['b.pdf', 'Question N'],
      ['a.pdf', 'Q N'],
      ['b.pdf', 'Q N'],
    ]);
    expect(current().rows.map((r) => r.status)).toEqual(['ready', 'ready']);
    expect(current().progress).toBeNull();
  });
});

describe('Workspace: re-run and the open paper', () => {
  it('stays in the editor on the paper that was open while the batch re-runs', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const run = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await run;
    workspace.open(1);

    const rerun = workspace.pickRuleSet({ ...questionNRuleSet, name: 'Other' });
    expect(current().screen).toBe('workspace');
    expect(current().selection.paper).toBe(1);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await rerun;

    expect(current().screen).toBe('workspace');
    expect(current().selection.paper).toBe(1);
  });

  it('drops an edit rebuild that finishes after a re-run started', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const run = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await run;
    void workspace.applyEdits(0, { questions: { d1: { discarded: true } } });

    void workspace.pickRuleSet({ ...questionNRuleSet, name: 'Other' });
    const rerun = workspace.confirmRerun();
    await gate.finish('a.pdf', { plan: okPlan(1), worksheetPdf: new Uint8Array([1]) });
    await gate.finish('a.pdf', { plan: okPlan(4), worksheetPdf: new Uint8Array([2]) });
    await rerun;

    expect(current().rows[0].note).toBe('4 questions');
    expect(current().hasEdits).toBe(false);
  });
});

describe('Workspace: batch settings', () => {
  it('a settings change rebuilds each worksheet from its plan, and Download waits for it', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await running;

    workspace.setOptions({ ...defaultOptions, workingSpace: 'page' });
    expect(current().options.workingSpace).toBe('page');
    expect(current().rebuilding).toBe(2);
    expect(current().download.disabledReason).toBe('Download waits until the worksheets are rebuilt.');
    await gate.finish('a.pdf');
    expect(current().rebuilding).toBe(1);
    await gate.finish('b.pdf');

    expect(current().rebuilding).toBe(0);
    expect(current().download.disabledReason).toBeNull();
    const rebuilds = gate.requests.slice(2);
    expect(rebuilds.map((r) => [r.name, r.request.options.workingSpace, r.request.previousPlan?.questions.length])).toEqual([
      ['a.pdf', 'page', 2],
      ['b.pdf', 'page', 2],
    ]);
  });

  it('a change during a rebuild builds the paper again with the newest settings', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    workspace.setOptions({ ...defaultOptions, workingSpace: 'page' });
    workspace.setOptions({ ...defaultOptions, workingSpace: 'quarter' });
    await gate.finish('a.pdf');
    expect(current().rebuilding).toBe(1);
    await gate.finish('a.pdf');

    expect(current().rebuilding).toBe(0);
    expect(gate.requests.slice(1).map((r) => r.request.options.workingSpace)).toEqual(['page', 'quarter']);
  });

  it('a change while the batch works rebuilds the finished papers and builds the rest with it', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('b.pdf'), paper('c.pdf')]);
    await gate.finish('a.pdf');

    workspace.setOptions({ ...defaultOptions, workingSpace: 'page' });
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await gate.finish('c.pdf');
    await running;
    await gate.finish('b.pdf');

    const built = gate.requests.map((r) => [r.name, r.request.options.workingSpace, !!r.request.previousPlan]);
    expect(built).toEqual([
      ['a.pdf', 'half', false],
      ['b.pdf', 'half', false],
      ['a.pdf', 'page', true],
      ['c.pdf', 'page', false],
      ['b.pdf', 'page', true],
    ]);
    expect(current().rebuilding).toBe(0);
    expect(current().download.disabledReason).toBeNull();
  });

  it('keeps each paper’s edits and leaves papers without a worksheet alone', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('locked.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('locked.pdf', { plan: { ...okPlan(), status: 'invalid', invalidReason: 'password' }, worksheetPdf: null });
    await running;
    const edited = workspace.applyEdits(0, { questions: { d2: { discarded: true } } });
    await gate.finish('a.pdf');
    await edited;

    workspace.setOptions({ ...defaultOptions, keepFrontMatter: false });
    expect(current().rows.map((r) => r.rebuilding)).toEqual([true, false]);
    await gate.finish('a.pdf');

    const last = gate.requests.at(-1)!;
    expect([last.name, last.request.edits, last.request.options.keepFrontMatter]).toEqual(['a.pdf', { questions: { d2: { discarded: true } } }, false]);
    expect(gate.requests).toHaveLength(4);
  });

  it('before any drop, settings change only what the first batch is built with', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);

    workspace.setOptions({ ...defaultOptions, workingSpaceStyle: 'grid' });
    expect(gate.requests).toHaveLength(0);
    expect(current().rebuilding).toBe(0);
    void workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');

    expect(gate.requests.map((r) => r.request.options.workingSpaceStyle)).toEqual(['grid']);
  });

  it('setting the same values again rebuilds nothing', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    workspace.setOptions({ ...defaultOptions });

    expect(current().rebuilding).toBe(0);
    expect(gate.requests).toHaveLength(1);
  });
});

describe('Workspace: batch settings against the rule set’s defaults', () => {
  it('a setting is changed for this batch only while it differs from the rule set’s default, and choosing the default clears it', () => {
    const { workspace, current } = workspaceWith(gatedBuild());
    expect(current().changed).toEqual({ workingSpace: false, keepFrontMatter: false });

    workspace.setOptions({ ...defaultOptions, workingSpace: 'page' });
    expect(current().changed).toEqual({ workingSpace: true, keepFrontMatter: false });
    workspace.setOptions({ ...defaultOptions, workingSpace: 'page', keepFrontMatter: false });
    expect(current().changed).toEqual({ workingSpace: true, keepFrontMatter: true });

    workspace.setOptions({ ...defaultOptions, keepFrontMatter: false });
    expect(current().changed).toEqual({ workingSpace: false, keepFrontMatter: true });
  });

  it('when the rule set’s defaults change, a setting that follows them takes the new value and a changed one keeps the student’s', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    workspace.setOptions({ ...defaultOptions, workingSpace: 'quarter' });
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    const rerun = workspace.pickRuleSet({ ...questionNRuleSet, defaults: { workingSpace: 'full', keepFrontMatter: false } });
    await gate.finish('a.pdf');
    await rerun;

    expect(current().options).toEqual({ workingSpace: 'quarter', workingSpaceStyle: 'blank', keepFrontMatter: false });
    expect(current().changed).toEqual({ workingSpace: true, keepFrontMatter: false });
    expect(gate.requests.at(-1)!.request.options).toEqual(current().options);
  });

  it('Reset puts one setting back to the rule set’s value and rebuilds with it', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    workspace.setOptions({ ...defaultOptions, workingSpace: 'page', keepFrontMatter: false });
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    workspace.reset('workingSpace');
    await gate.finish('a.pdf');

    expect(current().options).toEqual({ workingSpace: 'half', workingSpaceStyle: 'blank', keepFrontMatter: false });
    expect(current().changed).toEqual({ workingSpace: false, keepFrontMatter: true });
    expect(gate.requests.at(-1)!.request.options.workingSpace).toBe('half');
  });

  it('a new batch starts with no changes, after Start over or after cancelling the first run', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    workspace.setOptions({ ...defaultOptions, workingSpace: 'page', keepFrontMatter: false });
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;
    workspace.open(0);

    workspace.startOver();
    expect(current().changed).toEqual({ workingSpace: false, keepFrontMatter: false });
    expect(current().options).toEqual(defaultOptions);

    workspace.setOptions({ ...defaultOptions, workingSpace: 'quarter' });
    void workspace.add([paper('b.pdf')]);
    workspace.cancel();
    expect(current().options).toEqual(defaultOptions);
  });

  it('never ties Style to the rule set: it shows no change and survives a switch and a new batch', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    workspace.setOptions({ ...defaultOptions, workingSpaceStyle: 'grid' });
    expect(current().changed).toEqual({ workingSpace: false, keepFrontMatter: false });

    void workspace.pickRuleSet({ ...questionNRuleSet, name: 'Other', defaults: { workingSpace: 'page', keepFrontMatter: false } });
    expect(current().options.workingSpaceStyle).toBe('grid');
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;
    workspace.open(0);
    workspace.startOver();

    expect(current().options).toEqual({ workingSpace: 'page', workingSpaceStyle: 'grid', keepFrontMatter: false });
  });

  it('forgets a change that equals the new rule set’s default', () => {
    const { workspace, current } = workspaceWith(gatedBuild());
    workspace.setOptions({ ...defaultOptions, workingSpace: 'page', keepFrontMatter: false });

    void workspace.pickRuleSet({ ...questionNRuleSet, name: 'Other', defaults: { workingSpace: 'page', keepFrontMatter: true } });
    expect(current().changed).toEqual({ workingSpace: false, keepFrontMatter: true });
    void workspace.pickRuleSet(questionNRuleSet);

    expect(current().options).toEqual({ workingSpace: 'half', workingSpaceStyle: 'blank', keepFrontMatter: false });
    expect(current().changed).toEqual({ workingSpace: false, keepFrontMatter: true });
  });
});

describe('Workspace: re-run and Undo', () => {
  it('a re-run drops the removed paper for good, so Undo can’t bring back a stale row', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const run = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await run;
    workspace.remove(1);
    expect(current().removed).toEqual({ name: 'b.pdf' });

    const rerun = workspace.pickRuleSet({ ...questionNRuleSet, name: 'Other' });
    expect(current().removed).toBeNull();
    await gate.finish('a.pdf');
    await rerun;

    expect(current().rows.map((r) => r.name)).toEqual(['a.pdf']);
  });
});

describe('Workspace: questions marked by hand', () => {
  const marked = (status: 'unreadable' | 'no-questions', count: number): Plan => {
    const plan = okPlan(count);
    const questions = plan.questions.map((q) => ({ ...q, id: `e${q.id.slice(1)}`, byHand: true }));
    return { ...plan, status, questions, detected: [] };
  };
  const mark = { added: [{ id: 'e1', start: { page: 1, top: 0 }, end: { page: 1, top: 400 }, byHand: true }] };

  it('keeps a scanned paper under Needs a check once its questions are marked, until Looks right makes it Ready for Download', async () => {
    const gate = gatedBuild();
    const { workspace, current, saved } = workspaceWith(gate);
    const running = workspace.add([paper('scan.pdf'), paper('a.pdf')]);
    await gate.finish('scan.pdf', { plan: marked('unreadable', 0), worksheetPdf: null });
    await gate.finish('a.pdf');
    await running;
    expect(current().counts).toEqual({ ready: 1, finding: 0, 'needs-check': 1, 'cant-open': 0 });
    expect(current().download.label).toBe('Download 1 of 2');

    const rebuild = workspace.applyEdits(0, mark);
    await gate.finish('scan.pdf', { plan: marked('unreadable', 2), worksheetPdf: new Uint8Array([3]) });
    await rebuild;

    expect(gate.requests[2].request).toMatchObject({ edits: mark, previousPlan: { status: 'unreadable' } });
    expect(current().rows[0]).toMatchObject({ status: 'worksheet-needs-check', failure: null, note: '2 questions · marked by hand' });
    expect(current().counts).toEqual({ ready: 1, finding: 0, 'needs-check': 1, 'cant-open': 0 });
    expect(current().download.label).toBe('Download 1 of 2');

    workspace.looksRight(0);
    expect(current().counts).toEqual({ ready: 2, finding: 0, 'needs-check': 0, 'cant-open': 0 });
    expect(current().groups.map((g) => g.heading)).toEqual(['Ready']);
    expect(current().download).toMatchObject({ label: 'Download 2 worksheets', skipLine: null });
    await workspace.download();
    expect(saved[0].type).toBe('application/zip');
  });

  it('puts a paper back under Needs a check when its last marked question is taken away', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('none.pdf')]);
    await gate.finish('none.pdf', { plan: marked('no-questions', 0), worksheetPdf: null });
    await running;

    const marking = workspace.applyEdits(0, mark);
    await gate.finish('none.pdf', { plan: marked('no-questions', 1), worksheetPdf: new Uint8Array([3]) });
    await marking;
    expect(current().rows[0]).toMatchObject({ status: 'worksheet-needs-check', note: '1 question · marked by hand' });

    const unmarking = workspace.applyEdits(0, {});
    await gate.finish('none.pdf', { plan: marked('no-questions', 0), worksheetPdf: null });
    await unmarking;
    expect(current().rows[0]).toMatchObject({ status: 'needs-check', failure: 'no-questions' });
  });

  it('rebuilds a paper with marked questions when a Batch setting changes, before Looks right', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('none.pdf')]);
    await gate.finish('none.pdf', { plan: marked('no-questions', 0), worksheetPdf: null });
    await running;
    const marking = workspace.applyEdits(0, mark);
    await gate.finish('none.pdf', { plan: marked('no-questions', 1), worksheetPdf: new Uint8Array([3]) });
    await marking;

    workspace.setOptions({ workingSpace: 'quarter', workingSpaceStyle: 'lined', keepFrontMatter: false });
    expect(current().rows[0].rebuilding).toBe(true);
    await gate.finish('none.pdf', { plan: marked('no-questions', 1), worksheetPdf: new Uint8Array([4]) });

    expect(gate.requests.at(-1)!.request).toMatchObject({
      edits: mark,
      options: { workingSpace: 'quarter', workingSpaceStyle: 'lined', keepFrontMatter: false },
    });
    expect(current().rows[0]).toMatchObject({ status: 'worksheet-needs-check', rebuilding: false });
  });

  it('leaves a paper with no questions found and none marked alone when a Batch setting changes', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('none.pdf')]);
    await gate.finish('none.pdf', { plan: marked('no-questions', 0), worksheetPdf: null });
    await running;

    workspace.setOptions({ ...defaultOptions, workingSpace: 'page' });

    expect(current().rows[0].rebuilding).toBe(false);
    expect(gate.requests).toHaveLength(1);
  });
});

describe('Workspace: Undo in the editor', () => {
  const discard = (...ids: string[]) => ({ questions: Object.fromEntries(ids.map((id) => [id, { discarded: true }])) });

  async function openPapers(...names: string[]) {
    const gate = gatedBuild();
    const view = workspaceWith(gate);
    const running = view.workspace.add(names.map((n) => paper(n)));
    for (const name of names) await gate.finish(name, { plan: okPlan(3), worksheetPdf: new Uint8Array([1]) });
    await running;
    view.workspace.open(0);
    return { gate, ...view };
  }

  it('steps back through several Not a question changes, one at a time, rebuilding with the earlier edits', async () => {
    const { gate, workspace, current } = await openPapers('a.pdf');
    void workspace.applyEdits(0, discard('d1'));
    await gate.finish('a.pdf');
    void workspace.applyEdits(0, discard('d1', 'd2'));
    await gate.finish('a.pdf');
    expect(current().canUndoEdit).toBe(true);

    void workspace.undoEdit(0);
    expect(current().rows[0].edits).toEqual(discard('d1'));
    await gate.finish('a.pdf');
    void workspace.undoEdit(0);
    await gate.finish('a.pdf');

    expect(gate.requests.slice(3).map((r) => r.request.edits)).toEqual([discard('d1'), {}]);
    expect(current().rows[0]).toMatchObject({ edits: {}, rebuilding: false });
    expect(current().canUndoEdit).toBe(false);
  });

  const kinds = {
    split: (n: number) => ({ questions: { d1: { subPartSplits: { [n]: true } } } }),
    merge: (n: number) => ({ questions: { d1: { subPartSplits: { [n]: false } } } }),
    rename: (n: number) => ({ added: [{ id: 'e1', name: { number: String(n), labelText: `Part ${n}` }, start: { page: 1, top: 0 }, end: { page: 1, top: 400 }, byHand: true }] }),
    move: (n: number) => ({ questions: { d2: { start: { page: 1, top: 100 * n } } } }),
  };

  for (const [kind, step] of Object.entries(kinds)) {
    it(`undoes several ${kind} changes in turn, last first`, async () => {
      const { gate, workspace, current } = await openPapers('a.pdf');
      for (const n of [1, 2, 3]) {
        void workspace.applyEdits(0, step(n));
        await gate.finish('a.pdf');
      }

      for (const expected of [step(2), step(1), {}]) {
        void workspace.undoEdit(0);
        await gate.finish('a.pdf');
        expect(current().rows[0].edits).toEqual(expected);
      }
      await workspace.undoEdit(0);
      expect(gate.requests).toHaveLength(7);
    });
  }

  it('keeps each paper’s history apart, so Undo on one paper never changes another', async () => {
    const { gate, workspace, current } = await openPapers('a.pdf', 'b.pdf');
    void workspace.applyEdits(0, discard('d1'));
    await gate.finish('a.pdf');
    void workspace.applyEdits(1, discard('d2'));
    await gate.finish('b.pdf');

    void workspace.undoEdit(0);
    await gate.finish('a.pdf');
    expect(current().rows.map((r) => r.edits)).toEqual([{}, discard('d2')]);
    expect(current().canUndoEdit).toBe(false);

    workspace.open(1);
    expect(current().canUndoEdit).toBe(true);
    void workspace.undoEdit(1);
    await gate.finish('b.pdf');
    expect(current().rows.map((r) => r.edits)).toEqual([{}, {}]);
  });

  it('clears the history when the batch re-runs with another rule set, so Undo does nothing', async () => {
    const { gate, workspace, current } = await openPapers('a.pdf');
    void workspace.applyEdits(0, discard('d1'));
    await gate.finish('a.pdf');

    await workspace.pickRuleSet({ ...questionNRuleSet, name: 'Other' });
    const rerun = workspace.confirmRerun();
    await gate.finish('a.pdf');
    await rerun;
    expect(current().canUndoEdit).toBe(false);

    await workspace.undoEdit(0);
    expect(gate.requests).toHaveLength(3);
    expect(current().rows[0].edits).toEqual({});
  });

  it('clears the history when a paper is built afresh from a new copy', async () => {
    const { gate, workspace, current } = await openPapers('a.pdf');
    void workspace.applyEdits(0, discard('d1'));
    await gate.finish('a.pdf');

    const replacing = workspace.replace(0, paper('a.pdf'));
    await gate.finish('a.pdf');
    await replacing;

    expect(current().canUndoEdit).toBe(false);
    await workspace.undoEdit(0);
    expect(gate.requests).toHaveLength(3);
  });

  it('Start over drops every history, and an edit undone back to nothing leaves “and your edits” out', async () => {
    const { gate, workspace, current } = await openPapers('a.pdf');
    void workspace.applyEdits(0, discard('d1'));
    await gate.finish('a.pdf');
    void workspace.undoEdit(0);
    await gate.finish('a.pdf');
    void workspace.applyEdits(0, discard('d2'));
    await gate.finish('a.pdf');
    void workspace.undoEdit(0);
    await gate.finish('a.pdf');

    workspace.askStartOver();
    expect(current().startOver?.[0]).toBe('This clears 1 paper.');
    workspace.startOver();
    expect(current().canUndoEdit).toBe(false);
    expect(current().rows).toEqual([]);
  });

  it('keeps a paper’s history through its removal and the removal’s Undo', async () => {
    const { gate, workspace, current } = await openPapers('a.pdf', 'b.pdf');
    void workspace.applyEdits(0, discard('d1'));
    await gate.finish('a.pdf');
    workspace.remove(0);
    workspace.undo();
    expect(current().canUndoEdit).toBe(true);

    void workspace.undoEdit(0);
    await gate.finish('a.pdf');
    expect(current().rows[0].edits).toEqual({});
  });
});

describe('Workspace: Looks right', () => {
  const warned = (count = 3): BuildResult => ({
    plan: { ...okPlan(count), warnings: [{ kind: 'two-column', pages: [1], message: 'Two columns' }] },
    worksheetPdf: new Uint8Array([1]),
  });
  const clean: BuildResult = { plan: okPlan(3), worksheetPdf: new Uint8Array([2]) };

  async function batch() {
    const gate = gatedBuild();
    const view = workspaceWith(gate);
    const running = view.workspace.add([paper('warned.pdf'), paper('ok.pdf')]);
    await gate.finish('warned.pdf', warned());
    await gate.finish('ok.pdf');
    await running;
    view.workspace.open(0);
    return { gate, ...view };
  }

  it('leaves a paper with a warning out of Download until Looks right marks it Ready', async () => {
    const { workspace, current, saved } = await batch();
    expect(ROW_STATUSES[current().rows[0].status].label).toBe('Needs a check');
    expect(current().download).toMatchObject({ included: 1, caption: '1 worksheet as a PDF.' });

    workspace.looksRight(0);

    expect(current().rows[0]).toMatchObject({ status: 'ready', note: 'Two columns' });
    expect(current().counts).toMatchObject({ ready: 2, 'needs-check': 0 });
    expect(current().download).toMatchObject({ included: 2, caption: '2 worksheets as a ZIP.' });
    await workspace.download();
    expect(saved.map((f) => f.type)).toEqual(['application/zip']);
  });

  it('does nothing on a paper that is already Ready or has no worksheet yet', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('scan.pdf')]);
    await gate.finish('scan.pdf', { plan: { ...okPlan(0), status: 'unreadable' }, worksheetPdf: null });
    await running;

    workspace.looksRight(0);

    expect(current().rows[0]).toMatchObject({ status: 'needs-check', failure: 'unreadable' });
    expect(current().download.included).toBe(0);
  });

  it('changes alone never clear Needs a check, even when the rebuilt paper has no warning left', async () => {
    const { gate, workspace, current } = await batch();
    void workspace.applyEdits(0, { questions: { d1: { discarded: true } } });
    await gate.finish('warned.pdf', clean);

    expect(ROW_STATUSES[current().rows[0].status].label).toBe('Needs a check');
    expect(current().download.included).toBe(1);
  });

  it('keeps the mark through later changes and Undo', async () => {
    const { gate, workspace, current } = await batch();
    workspace.looksRight(0);
    void workspace.applyEdits(0, { questions: { d1: { discarded: true } } });
    await gate.finish('warned.pdf', warned(2));
    void workspace.undoEdit(0);
    await gate.finish('warned.pdf', warned());

    expect(current().rows[0].status).toBe('ready');
    expect(current().download.included).toBe(2);
  });

  it('forgets the mark when the paper re-runs', async () => {
    const { gate, workspace, current } = await batch();
    workspace.looksRight(0);

    const rerun = workspace.pickRuleSet({ ...questionNRuleSet, name: 'Other' });
    await gate.finish('warned.pdf', warned());
    await gate.finish('ok.pdf');
    await rerun;

    expect(ROW_STATUSES[current().rows[0].status].label).toBe('Needs a check');
    expect(current().download.included).toBe(1);
  });
});


describe('Workspace: start over', () => {
  async function editorOpen(names: string[]) {
    const gate = gatedBuild();
    const setup = workspaceWith(gate);
    const running = setup.workspace.add(names.map((n) => paper(n)));
    for (const name of names) await gate.finish(name);
    await running;
    setup.workspace.open(0);
    return { ...setup, gate };
  }

  it('asks in the Question Editor, saying how many papers it clears', async () => {
    const { workspace, current } = await editorOpen(['a.pdf', 'b.pdf']);

    workspace.askStartOver();

    expect(current().startOver).toEqual(['This clears 2 papers.', 'Download your worksheets first to keep them.']);
  });

  it('says 1 paper and mentions edits when the Question Editor has changes', async () => {
    const { workspace, current, gate } = await editorOpen(['a.pdf']);
    const rebuild = workspace.applyEdits(0, { questions: { d2: { discarded: true } } });
    await gate.finish('a.pdf');
    await rebuild;

    workspace.askStartOver();

    expect(current().startOver).toEqual(['This clears 1 paper and your edits.', 'Download your worksheets first to keep them.']);
  });

  it('does not ask on the set-up card', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;

    workspace.askStartOver();

    expect(current().startOver).toBeNull();
  });

  it('Keep working closes the question and leaves the Batch as it was', async () => {
    const { workspace, current } = await editorOpen(['a.pdf', 'b.pdf']);
    workspace.askStartOver();

    workspace.keepWorking();

    expect(current().startOver).toBeNull();
    expect(current().screen).toBe('workspace');
    expect(current().rows).toHaveLength(2);
  });

  it('clears the Batch, selection and Undo, and returns to the empty set-up card', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    try {
      const { workspace, current } = await editorOpen(['a.pdf', 'b.pdf', 'c.pdf']);
      workspace.selectQuestion('d1');
      workspace.remove(2);
      workspace.askStartOver();

      workspace.startOver();

      expect(current().screen).toBe('setup');
      expect(current().rows).toEqual([]);
      expect(current().selection).toEqual({ paper: null, question: null, view: 'worksheet' });
      expect(current().removed).toBeNull();
      expect(current().startOver).toBeNull();
      expect(current().hasEdits).toBe(false);
      workspace.undo();
      expect(current().rows).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops a Batch still finding questions', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');
    workspace.open(0);
    workspace.askStartOver();

    workspace.startOver();
    await gate.finish('b.pdf');
    await running;

    expect(current().rows).toEqual([]);
    expect(current().progress).toBeNull();
    expect(current().screen).toBe('setup');
  });
});
