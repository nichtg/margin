import { describe, expect, it } from 'vitest';
import type { NearMiss, Plan, RuleSet } from '../../src/engine';
import { canonicalJson } from '../../src/ruleSets/codec';
import { addedFixes, fixResultLine, undoableFix, withFix, withoutLatest } from '../../src/ui/ruleSets/fixHistory';
import type { NearMissGroup } from '../../src/ui/ruleSets/preview';
import { questionNRuleSet } from '../support/ruleSets';

const tut1 = { name: 'tut1.pdf', size: 1, arrayBuffer: async () => new ArrayBuffer(0) };
const tut2 = { name: 'tut2.pdf', size: 1, arrayBuffer: async () => new ArrayBuffer(0) };

const nearMiss: NearMiss = { labelText: 'Qn 1.', word: 'Qn', number: '1', symbol: '.', lineText: 'Qn 1. Define.', page: 2, top: 0, bottom: 10, left: 0, right: 10, fix: { word: 'Qn', symbol: '.' } };
const qnGroup: NearMissGroup = { fix: { word: 'Qn', symbol: '.' }, form: 'Qn N.', nearMisses: [nearMiss], sentence: '', button: '' };

const twoQuestions = { status: 'ok', questions: [{}, {}] } as Plan;

describe('One-tap fix history', () => {
  it('adds the fix to the question labels and offers Undo on the paper it was made on', () => {
    const { steps, questionLabel } = withFix([], questionNRuleSet, qnGroup, tut1);
    expect(questionLabel.words).toContain('Qn');
    const undoable = undoableFix(steps, tut1, questionLabel);

    expect(undoable?.form).toBe('Qn N.');
    expect(addedFixes(steps, tut1, undoable)).toEqual([{ form: 'Qn N.', page: 2, undo: true }]);
    expect(undoableFix(steps, tut2, questionLabel)).toBeNull();
    expect(addedFixes(steps, tut2, null)).toEqual([]);
  });

  it('offers no Undo once the question labels were changed by hand', () => {
    const { steps, questionLabel } = withFix([], questionNRuleSet, qnGroup, tut1);
    expect(undoableFix(steps, tut1, { ...questionLabel, words: [...questionLabel.words, 'Part'] })).toBeNull();
  });

  it('Undo restores the question labels from before the fix', () => {
    const fixed = withFix([], questionNRuleSet, qnGroup, tut1);
    const undone = withoutLatest(fixed.steps, fixed.steps[0]);
    expect(undone).toEqual({ steps: [], questionLabel: questionNRuleSet.questionLabel });
  });

  it('says what the fix finds once the preview was built from the current draft, with the batch count made from it', () => {
    const { steps, questionLabel } = withFix([], questionNRuleSet, qnGroup, tut1);
    const ruleSet: RuleSet = { ...questionNRuleSet, questionLabel };
    const undoable = undoableFix(steps, tut1, questionLabel);
    const line = (builtWith: RuleSet, batchCount: Parameters<typeof fixResultLine>[0]['batchCount'] = null) =>
      fixResultLine({ undoable, plan: twoQuestions, builtWith, ruleSet, batchCount });

    expect(line(questionNRuleSet)).toBeNull();
    expect(line(structuredClone(ruleSet))).toBe('Now finds 2 questions');
    expect(line(ruleSet, { key: canonicalJson(questionNRuleSet), finding: { finding: 1, total: 2 } })).toBe('Now finds 2 questions');
    expect(line(ruleSet, { key: canonicalJson(ruleSet), finding: { finding: 1, total: 2 } })).toBe('Now finds 2 questions · 1 of 2 papers in your batch');
  });
});
