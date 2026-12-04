import { describe, expect, it } from 'vitest';
import type { BuildResult, Plan } from '../../src/engine';
import { PASSWORD_MESSAGE } from '../../src/engine/openSource';
import { Workspace, type BuildRequest, type WorkspaceState } from '../../src/workspace';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const paper = (name: string, size = 10) => ({
  name,
  size,
  arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer,
});

const okPlan = (questions = 2): Plan => ({
  status: 'ok',
  pageCount: 1,
  ignoreZones: { mode: 'auto', zones: [] },
  frontMatter: null,
  endMarker: null,
  questions: Array.from({ length: questions }, (_, i) => ({
    number: String(i + 1),
    labelText: `Question ${i + 1}`,
    regions: [],
    kind: 'plain' as const,
    subParts: [],
    split: false,
    discarded: false,
  })),
  rejectedCandidates: [],
  warnings: [],
});

// A fake build function whose builds finish only when the test says so, oldest first per paper.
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

  it('counts papers done out of the batch while it works, then opens the first paper', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);

    void workspace.add([paper('a.pdf'), paper('b.pdf')]);
    expect(current().screen).toBe('progress');
    expect(current().progress).toEqual({ done: 0, total: 2 });
    expect(current().rows.map((r) => r.status)).toEqual(['working', 'waiting']);

    await gate.finish('a.pdf');
    expect(current().progress).toEqual({ done: 1, total: 2 });
    expect(current().rows.map((r) => r.status)).toEqual(['ready', 'working']);

    await gate.finish('b.pdf');
    expect(current().progress).toBeNull();
    expect(current().screen).toBe('workspace');
    expect(current().selection.paper).toBe(0);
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

    expect(current().screen).toBe('progress');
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

    workspace.selectQuestion('2');
    workspace.showView('source');
    expect(current().selection).toEqual({ paper: 0, question: '2', view: 'source' });

    workspace.open(1);
    expect(current().selection).toEqual({ paper: 1, question: null, view: 'worksheet' });
  });
});

describe('Workspace: statuses and counts', () => {
  const plan = (status: Plan['status'], message?: string): Plan => ({ ...okPlan(0), status, message });

  it('sorts finished papers into ready, to check and can’t open, keeping warnings under ready', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add(['ok', 'warned', 'scan', 'none', 'locked', 'crash'].map((n) => paper(`${n}.pdf`)));
    await gate.finish('ok.pdf');
    await gate.finish('warned.pdf', {
      plan: { ...okPlan(3), warnings: [{ kind: 'two-column', pages: [1], message: 'Two columns' }] },
      worksheetPdf: new Uint8Array([1]),
    });
    await gate.finish('scan.pdf', { plan: plan('unreadable'), worksheetPdf: null });
    await gate.finish('none.pdf', { plan: plan('no-questions'), worksheetPdf: null });
    await gate.finish('locked.pdf', { plan: plan('invalid', PASSWORD_MESSAGE), worksheetPdf: null });
    await gate.fail('crash.pdf', 'worker crashed');
    await running;

    expect(current().rows.map((r) => [r.status, r.note])).toEqual([
      ['ready', '2 questions'],
      ['ready-with-warnings', '3 questions · 1 warning'],
      ['to-check', 'Scanned, so no text to read'],
      ['to-check', 'No questions found'],
      ['cant-open', 'Password-protected'],
      ['cant-open', 'Margin can’t open this file'],
    ]);
    expect(current().counts).toEqual({ ready: 2, 'to-check': 2, 'cant-open': 2 });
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
  const locked: BuildResult = { plan: { ...okPlan(0), status: 'invalid', message: PASSWORD_MESSAGE }, worksheetPdf: null };

  it('is off while the batch works, saying why', async () => {
    const gate = gatedBuild();
    const { workspace, current, saved } = workspaceWith(gate);
    void workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');

    expect(current().download).toMatchObject({ label: 'Download', disabledReason: 'Download turns on when all 2 papers are done.' });
    await workspace.download();
    expect(saved).toEqual([]);
  });

  it('saves one paper as its own PDF, not a ZIP', async () => {
    const { workspace, saved } = await batchOf({ 'calculus.pdf': null });

    expect(workspace.state.download).toMatchObject({ label: 'Download worksheet', format: 'pdf', skipLine: null, disabledReason: null });
    await workspace.download();
    expect(saved.map((f) => [f.name, f.type, new TextDecoder().decode(f.bytes)])).toEqual([
      ['calculus.pdf', 'application/pdf', 'worksheet calculus.pdf'],
    ]);
  });

  it('saves every worksheet of a bigger batch as one ZIP', async () => {
    const { workspace, saved } = await batchOf({ 'a.pdf': null, 'b.pdf': null });

    expect(workspace.state.download).toMatchObject({ label: 'Download 2 worksheets', format: 'zip', skipLine: null });
    await workspace.download();
    expect(saved.map((f) => [f.name, f.type])).toEqual([['margin-worksheets-2026-12-04.zip', 'application/zip']]);
  });

  it('reads "Download N of M" and says in words what it skips', async () => {
    const { workspace } = await batchOf({ 'a.pdf': null, 'b.pdf': null, 'c.pdf': notFound, 'd.pdf': locked });

    expect(workspace.state.download).toMatchObject({
      included: 2,
      total: 4,
      label: 'Download 2 of 4',
      skipLine: 'Download skips 1 paper until its questions are marked, and 1 file Margin can’t open.',
    });
  });

  it('downloads the one worksheet as a PDF when the rest of the batch is skipped', async () => {
    const { workspace, saved } = await batchOf({ 'a.pdf': null, 'c.pdf': notFound });

    expect(workspace.state.download).toMatchObject({ label: 'Download 1 of 2', format: 'pdf' });
    await workspace.download();
    expect(saved.map((f) => f.name)).toEqual(['a.pdf']);
  });

  it('has nothing to download when no paper has a worksheet', async () => {
    const { workspace } = await batchOf({ 'c.pdf': notFound });

    expect(workspace.state.download.disabledReason).toBe('No worksheets to download yet.');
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
    expect(current().selection.paper).toBe(0);
  });

  it('rebuilds a paper from its plan with the student’s edits, and tracks unsaved edits', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const running = workspace.add([paper('a.pdf')]);
    await gate.finish('a.pdf');
    await running;
    expect(current().hasEdits).toBe(false);

    const rebuild = workspace.applyEdits(0, { discarded: ['2'] });
    expect(current().rows[0].rebuilding).toBe(true);
    expect(current().download.disabledReason).toBe('Download waits until the worksheets are rebuilt.');
    await gate.finish('a.pdf', { plan: okPlan(1), worksheetPdf: new Uint8Array([2]) });
    await rebuild;

    const request = gate.requests[1].request;
    expect(request.edits).toEqual({ discarded: ['2'] });
    expect(request.plan?.questions).toHaveLength(2);
    expect(current().rows[0]).toMatchObject({ rebuilding: false, note: '1 question' });
    expect(current().hasEdits).toBe(true);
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

  it('without edits, re-runs the whole batch straight away with the new rule set', async () => {
    const { gate, workspace, current } = await finishedBatch(['a.pdf', 'b.pdf']);

    const rerun = workspace.pickRuleSet(otherRuleSet);
    expect(current().ruleSet).toBe(otherRuleSet);
    expect(current().progress).toEqual({ done: 0, total: 2 });
    expect(current().rows.map((r) => r.status)).toEqual(['working', 'waiting']);
    expect(current().download.disabledReason).toBe('Download turns on when all 2 papers are done.');
    await gate.finish('a.pdf', { plan: okPlan(3), worksheetPdf: new Uint8Array([1]) });
    await gate.finish('b.pdf');
    await rerun;

    expect(gate.requests.slice(2).map((r) => [r.name, r.request.ruleSet.name, r.request.options.workingSpace])).toEqual([
      ['a.pdf', 'Q N', 'full'],
      ['b.pdf', 'Q N', 'full'],
    ]);
    expect(current().rows.map((r) => r.note)).toEqual(['3 questions', '2 questions']);
    expect(current().progress).toBeNull();
    expect(current().screen).toBe('workspace');
  });

  it('with edits, asks first, saying how many papers run again, and Cancel keeps everything', async () => {
    const { gate, workspace, current } = await finishedBatch(['a.pdf', 'b.pdf']);
    const edit = workspace.applyEdits(1, { discarded: ['2'] });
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

  it('with edits, re-runs once confirmed and discards the edits', async () => {
    const { gate, workspace, current } = await finishedBatch(['a.pdf']);
    const edit = workspace.applyEdits(0, { discarded: ['2'] });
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
    expect(last.plan).toBeUndefined();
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
  it('shows the progress card while the batch re-runs, then reopens the paper that was open', async () => {
    const gate = gatedBuild();
    const { workspace, current } = workspaceWith(gate);
    const run = workspace.add([paper('a.pdf'), paper('b.pdf')]);
    await gate.finish('a.pdf');
    await gate.finish('b.pdf');
    await run;
    workspace.open(1);

    const rerun = workspace.pickRuleSet({ ...questionNRuleSet, name: 'Other' });
    expect(current().screen).toBe('progress');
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
    void workspace.applyEdits(0, { discarded: ['1'] });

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
    expect(rebuilds.map((r) => [r.name, r.request.options.workingSpace, r.request.plan?.questions.length])).toEqual([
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

    const built = gate.requests.map((r) => [r.name, r.request.options.workingSpace, !!r.request.plan]);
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
    await gate.finish('locked.pdf', { plan: { ...okPlan(), status: 'invalid', message: PASSWORD_MESSAGE }, worksheetPdf: null });
    await running;
    const edited = workspace.applyEdits(0, { discarded: ['2'] });
    await gate.finish('a.pdf');
    await edited;

    workspace.setOptions({ ...defaultOptions, keepFrontMatter: false });
    expect(current().rows.map((r) => r.rebuilding)).toEqual([true, false]);
    await gate.finish('a.pdf');

    const last = gate.requests.at(-1)!;
    expect([last.name, last.request.edits, last.request.options.keepFrontMatter]).toEqual(['a.pdf', { discarded: ['2'] }, false]);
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
