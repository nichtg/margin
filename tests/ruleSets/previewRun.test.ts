import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuildRequest, BuildResult, NearMiss, Plan, PlannedQuestion, RuleSet } from '../../src/engine';
import type { RuleSetField } from '../../src/ruleSets/validate';
import type { NearMissGroup } from '../../src/ui/ruleSets/preview';
import { PreviewRun, WAIT_AFTER_CHANGE_MS, type PreviewInput, type PreviewRunState } from '../../src/ui/ruleSets/previewRun';
import { paper } from '../support/gatedBuild';
import { questionNRuleSet } from '../support/ruleSets';

const previewPaper = (name: string) => ({ id: 1, name, source: paper(name) });

const draft = (name: string) => ({ ...questionNRuleSet, name });

const planFinding = (...numbers: string[]) => ({ status: 'ok', questions: numbers.map((number) => ({ number }) as PlannedQuestion) }) as Plan;

const missOf = (word: string): NearMissGroup => ({
  fix: { word },
  form: `${word} N`,
  nearMisses: [{ word, page: 2 } as NearMiss],
  sentence: '',
  button: '',
});

const withLabel = (questionLabel: RuleSet['questionLabel'] | null): RuleSet => ({ ...questionNRuleSet, questionLabel: questionLabel! });

interface GatedBuild {
  paper: string;
  draft: string;
  finish: (plan: Plan) => Promise<unknown>;
  fail: (message: string) => Promise<unknown>;
}

const settle = () => vi.advanceTimersByTimeAsync(0);
const pause = () => vi.advanceTimersByTimeAsync(WAIT_AFTER_CHANGE_MS);

function previewWith(input: Partial<PreviewInput> = {}) {
  const builds: GatedBuild[] = [];
  const build = (bytes: Uint8Array, { ruleSet }: BuildRequest) =>
    new Promise<BuildResult>((resolve, reject) => {
      builds.push({
        paper: new TextDecoder().decode(bytes),
        draft: ruleSet.name,
        finish: (plan) => (resolve({ plan, worksheetPdf: null }), settle()),
        fail: (message) => (reject(new Error(message)), settle()),
      });
    });
  const run = new PreviewRun(build);
  let current: PreviewInput = { ruleSet: draft('first'), errors: [], paper: previewPaper('a.pdf'), batch: [], ...input };
  const change = (next: Partial<PreviewInput>) => run.update((current = { ...current, ...next }));
  change({});
  return { run, builds, change };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('Preview run: build errors', () => {
  it('a successful build clears the earlier build error', async () => {
    const { run, builds, change } = previewWith();
    await pause();
    await builds[0].fail('The build failed.');
    expect(run.state.buildError).toBe('The build failed.');

    change({ ruleSet: draft('second') });
    await pause();
    await builds[1].finish(planFinding('1'));

    expect(run.state.buildError).toBe('');
  });
});

describe('Preview run: the latest draft and paper', () => {
  it('several changes within the wait give one build, for the latest draft', async () => {
    const { run, builds, change } = previewWith();
    await vi.advanceTimersByTimeAsync(WAIT_AFTER_CHANGE_MS - 1);
    change({ ruleSet: draft('second') });
    await vi.advanceTimersByTimeAsync(WAIT_AFTER_CHANGE_MS - 1);
    change({ ruleSet: draft('third') });
    expect(builds).toEqual([]);

    await pause();
    expect(builds.map((b) => b.draft)).toEqual(['third']);

    const plan = planFinding('1');
    await builds[0].finish(plan);
    expect(run.state.built).toEqual({ plan, ruleSet: draft('third') });
  });

  it('ignores an older draft’s build that finishes last', async () => {
    const { run, builds, change } = previewWith();
    await pause();
    change({ ruleSet: draft('second') });
    await pause();

    await builds[1].finish(planFinding('1', '2'));
    await builds[0].finish(planFinding('1'));

    expect(run.state.built).toEqual({ plan: planFinding('1', '2'), ruleSet: draft('second') });
  });

  it('ignores an older draft’s failure', async () => {
    const { run, builds, change } = previewWith();
    await pause();
    change({ ruleSet: draft('second') });
    await builds[0].fail('Too late.');

    expect(run.state.buildError).toBe('');
  });

  it('ignores an older paper’s build that finishes last', async () => {
    const { run, builds, change } = previewWith();
    await pause();
    change({ paper: previewPaper('b.pdf') });
    await pause();
    expect(builds.map((b) => b.paper)).toEqual(['a.pdf', 'b.pdf']);

    await builds[1].finish(planFinding('1', '2'));
    await builds[0].finish(planFinding('1'));

    expect(run.state.built?.plan).toEqual(planFinding('1', '2'));
  });

  it('ignores an older paper that is read last', async () => {
    let finishReading!: (bytes: ArrayBuffer) => void;
    const slow = previewPaper('slow.pdf');
    slow.source.arrayBuffer = () => new Promise((resolve) => (finishReading = resolve));
    const { builds, change } = previewWith({ paper: slow });
    change({ paper: previewPaper('b.pdf') });
    await settle();
    finishReading(new ArrayBuffer(4));
    await pause();

    expect(builds.map((b) => b.paper)).toEqual(['b.pdf']);
  });

  it('does not build again when neither the draft nor the paper’s file changed', async () => {
    const a = previewPaper('a.pdf');
    const { builds, change } = previewWith({ paper: a });
    await pause();
    change({ paper: { ...a } });
    await pause();

    expect(builds).toHaveLength(1);
  });

  it('clears the Plan and the build error as soon as the paper changes', async () => {
    const { run, builds, change } = previewWith();
    await pause();
    await builds[0].finish(planFinding('1'));
    change({ ruleSet: draft('second') });
    await pause();
    await builds[1].fail('The build failed.');
    expect(run.state).toMatchObject({ built: { plan: planFinding('1') }, buildError: 'The build failed.' });

    change({ paper: previewPaper('b.pdf') });

    expect(run.state).toMatchObject({ built: null, buildError: '' });
  });
});

describe('Preview run: what it waits for', () => {
  const error = (field: RuleSetField) => ({ field, message: 'Fix this.' });

  it('says it is reading until the paper has its first Plan', async () => {
    const { run, builds } = previewWith();
    expect(run.state.waiting).toBe('reading');
    await pause();
    expect(run.state.waiting).toBe('reading');

    await builds[0].finish(planFinding('1'));
    expect(run.state.waiting).toBeNull();
  });

  it('waits for nothing without a paper', () => {
    const { run } = previewWith({ paper: null, errors: [error('endMarker.text')] });

    expect(run.state.waiting).toBeNull();
  });

  it('builds nothing while an error blocks the preview, and keeps the last Plan', async () => {
    const { run, builds, change } = previewWith();
    await pause();
    await builds[0].finish(planFinding('1'));

    change({ ruleSet: draft('broken'), errors: [error('name'), error('endMarker.text')] });
    await pause();
    expect(builds).toHaveLength(1);
    expect(run.state).toMatchObject({ waiting: 'broken', built: { plan: planFinding('1') } });

    change({ ruleSet: draft('fixed'), errors: [] });
    expect(run.state.waiting).toBeNull();
    await pause();
    expect(builds.map((b) => b.draft)).toEqual(['first', 'fixed']);
  });

  it('ignores a build that finishes after the draft broke', async () => {
    const { run, builds, change } = previewWith();
    await pause();
    change({ ruleSet: draft('broken'), errors: [error('ignoreZones')] });
    await builds[0].finish(planFinding('1'));

    expect(run.state.built).toBeNull();
  });

  it('previews a draft with no name', async () => {
    const { run, builds } = previewWith({ errors: [error('name')] });
    await pause();
    await builds[0].finish(planFinding('1'));

    expect(run.state).toMatchObject({ waiting: null, built: { plan: planFinding('1') } });
  });

  it('shows the paper with no Questions found while label words are missing', async () => {
    const { run, builds } = previewWith({ errors: [error('questionLabel.words')] });
    await pause();
    await builds[0].finish(planFinding('1', '2'));

    expect(run.state).toMatchObject({ waiting: null, built: { plan: planFinding() } });
  });
});

describe('Preview run: the paper’s bytes', () => {
  it('sends a fresh copy to each build, so a build may empty its own', async () => {
    const received: string[] = [];
    const run = new PreviewRun(async (bytes) => {
      received.push(new TextDecoder().decode(bytes));
      structuredClone(bytes, { transfer: [bytes.buffer as ArrayBuffer] });
      return { plan: planFinding('1'), worksheetPdf: null };
    });
    const a = previewPaper('a.pdf');
    run.update({ ruleSet: draft('first'), errors: [], paper: a, batch: [] });
    await pause();
    run.update({ ruleSet: draft('second'), errors: [], paper: a, batch: [] });
    await pause();

    expect(received).toEqual(['a.pdf', 'a.pdf']);
    expect(new TextDecoder().decode(run.state.sourcePdf!)).toBe('a.pdf');
  });

  it('says when the paper’s file can’t be read, until the paper changes', async () => {
    const gone = previewPaper('gone.pdf');
    gone.source.arrayBuffer = () => Promise.reject(new Error('NotFoundError'));
    const { run, builds, change } = previewWith({ paper: gone });
    await pause();
    expect(run.state).toMatchObject({ readFailed: true, buildError: '' });
    expect(builds).toEqual([]);

    change({ paper: previewPaper('b.pdf') });
    expect(run.state.readFailed).toBe(false);
  });
});

describe('Preview run: closing', () => {
  it('during the wait starts no build', async () => {
    const { run, builds } = previewWith();
    await settle();
    run.close();
    await pause();

    expect(builds).toEqual([]);
  });

  it('while the paper is being read starts no build', async () => {
    const { run, builds } = previewWith();
    run.close();
    await pause();

    expect(builds).toEqual([]);
  });

  it('during a build ignores its result', async () => {
    const { run, builds } = previewWith();
    await pause();
    run.close();
    const heard = vi.fn();
    run.subscribe(heard);
    heard.mockClear();
    await builds[0].finish(planFinding('1'));

    expect(heard).not.toHaveBeenCalled();
    expect(run.state.built).toBeNull();
  });
});

describe('Preview run: near-miss fixes', () => {
  it('gives back the new Question Labels and leaves the draft to its owner', () => {
    const { run, change } = previewWith();
    const fixed = run.addFix(missOf('Qn'));

    expect(fixed?.words).toEqual([...questionNRuleSet.questionLabel.words, 'Qn']);
    expect(run.state.fixes).toEqual([{ form: 'Qn N', page: 2, undo: false }]);

    change({ ruleSet: withLabel(fixed) });
    expect(run.state.fixes).toEqual([{ form: 'Qn N', page: 2, undo: true }]);
  });

  it('Undo gives back the Question Labels from before the latest fix, one fix at a time', () => {
    const { run, change } = previewWith();
    const first = run.addFix(missOf('Qn'));
    change({ ruleSet: withLabel(first) });
    change({ ruleSet: withLabel(run.addFix(missOf('Task'))) });
    expect(run.state.fixes.map((f) => [f.form, f.undo])).toEqual([['Qn N', false], ['Task N', true]]);

    const undone = run.undoFix();
    expect(undone).toEqual(first);
    change({ ruleSet: withLabel(undone) });
    expect(run.state.fixes.map((f) => [f.form, f.undo])).toEqual([['Qn N', true]]);

    expect(run.undoFix()).toEqual(questionNRuleSet.questionLabel);
    expect(run.state.fixes).toEqual([]);
  });

  it('offers Undo only on the paper the fix was made on', () => {
    const a = previewPaper('a.pdf');
    const { run, change } = previewWith({ paper: a });
    change({ ruleSet: withLabel(run.addFix(missOf('Qn'))) });

    change({ paper: previewPaper('b.pdf') });
    expect(run.state.fixes).toEqual([]);
    expect(run.undoFix()).toBeNull();

    change({ paper: a });
    expect(run.state.fixes.map((f) => f.undo)).toEqual([true]);
  });

  it('offers Undo only while the Question Labels are unchanged since the fix', () => {
    const { run, change } = previewWith();
    const fixed = withLabel(run.addFix(missOf('Qn')));
    change({ ruleSet: { ...fixed, name: 'Renamed' } });
    expect(run.state.fixes.map((f) => f.undo)).toEqual([true]);

    change({ ruleSet: withLabel({ ...fixed.questionLabel, words: [...fixed.questionLabel.words, 'Part'] }) });
    expect(run.state.fixes.map((f) => f.undo)).toEqual([false]);
    expect(run.undoFix()).toBeNull();
  });
});

describe('Preview run: the Batch count after a fix', () => {
  async function fixed(batch = [previewPaper('tut1.pdf'), previewPaper('tut2.pdf')]) {
    const shown = previewPaper('a.pdf');
    const preview = previewWith({ paper: shown, batch });
    const ruleSet = withLabel(preview.run.addFix(missOf('Qn')));
    await pause();
    preview.change({ ruleSet });
    const startCount = async () => {
      await pause();
      await preview.builds[1].finish(planFinding('1', '2'));
    };
    return { ...preview, shown, ruleSet, startCount };
  }

  it('says what the fix finds, then in how many papers of the Batch, once the pause is over', async () => {
    const { run, builds } = await fixed();
    await vi.advanceTimersByTimeAsync(WAIT_AFTER_CHANGE_MS - 1);
    expect(builds).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(builds.slice(1).map((b) => b.paper)).toEqual(['a.pdf', 'tut1.pdf']);
    expect(run.state.fixResult).toBeNull();

    await builds[1].finish(planFinding('1', '2'));
    expect(run.state.fixResult).toBe('Now finds 2 questions');

    await builds[2].finish(planFinding('1'));
    await builds[3].finish(planFinding());
    expect(run.state.fixResult).toBe('Now finds 2 questions · 1 of 2 papers in your batch');
  });

  it('ignores a count that arrives after the draft changed again', async () => {
    const { run, builds, change, ruleSet, startCount } = await fixed([previewPaper('tut1.pdf')]);
    await startCount();
    change({ ruleSet: { ...ruleSet, subPartStyles: [] } });
    await pause();
    await builds[3].finish(planFinding('1', '2', '3'));
    await builds[4].finish(planFinding());
    await builds[2].finish(planFinding('1'));

    expect(run.state.fixResult).toBe('Now finds 3 questions · 0 of 1 paper in your batch');
  });

  it('ignores a count that arrives after the paper changed', async () => {
    const { run, builds, change, shown, startCount } = await fixed([previewPaper('tut1.pdf')]);
    await startCount();
    change({ paper: previewPaper('b.pdf') });
    await builds[2].finish(planFinding('1'));
    change({ paper: shown });
    await pause();
    await builds.find((b, i) => i > 2 && b.paper === 'a.pdf')!.finish(planFinding('1', '2'));

    expect(run.state.fixResult).toBe('Now finds 2 questions');
  });

  it('counts again, without building the preview again, when the Batch’s papers change', async () => {
    const { run, builds, change, startCount } = await fixed([previewPaper('tut1.pdf')]);
    await startCount();
    change({ batch: [previewPaper('tut2.pdf')] });
    await builds[2].finish(planFinding('1'));
    expect(run.state.fixResult).toBe('Now finds 2 questions');

    await pause();
    expect(builds.slice(3).map((b) => b.paper)).toEqual(['tut2.pdf']);
    await builds[3].finish(planFinding());
    expect(run.state.fixResult).toBe('Now finds 2 questions · 0 of 1 paper in your batch');
  });

  it('does not count again when the Batch has the same papers', async () => {
    const tut1 = previewPaper('tut1.pdf');
    const { builds, change, startCount } = await fixed([tut1]);
    await startCount();
    change({ batch: [{ ...tut1 }] });
    await pause();

    expect(builds).toHaveLength(3);
  });

  it('stops counting once the fix is undone', async () => {
    const { run, builds, change } = await fixed();
    change({ ruleSet: withLabel(run.undoFix()) });
    await pause();

    expect(builds.slice(1).map((b) => b.paper)).toEqual(['a.pdf']);
    expect(run.state.fixResult).toBeNull();
  });

  it('does not count while an error blocks the preview', async () => {
    const { builds, change } = await fixed();
    change({ errors: [{ field: 'endMarker.text', message: 'Fix this.' }] });
    await pause();

    expect(builds).toHaveLength(1);
  });

  it('closing during the wait starts no count', async () => {
    const { run, builds } = await fixed();
    run.close();
    await pause();

    expect(builds).toHaveLength(1);
  });

  it('closing during a count ignores its result', async () => {
    const { run, builds, startCount } = await fixed([previewPaper('tut1.pdf')]);
    await startCount();
    run.close();
    const heard = vi.fn();
    run.subscribe(heard);
    heard.mockClear();
    await builds[2].finish(planFinding('1'));

    expect(heard).not.toHaveBeenCalled();
  });
});

describe('Preview run: as a store', () => {
  it('gives a subscriber the state at once, then each new one until it unsubscribes', async () => {
    const { run, builds, change } = previewWith();
    const heard: PreviewRunState[] = [];
    const stop = run.subscribe((state) => heard.push(state));
    expect(heard).toEqual([run.state]);

    await pause();
    await builds[0].finish(planFinding('1'));
    expect(heard.at(-1)?.built?.plan).toEqual(planFinding('1'));

    stop();
    const count = heard.length;
    change({ paper: null });
    expect(heard).toHaveLength(count);
  });
});
