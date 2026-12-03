import { describe, expect, it } from 'vitest';
import { starterRuleSets } from '../../src/ruleSets/starters';
import { validateRuleSet } from '../../src/ruleSets/validate';
import type { RuleSet } from '../../src/engine';

const ruleSet = (change: (r: RuleSet) => void): RuleSet => {
  const r = structuredClone(starterRuleSets[1]);
  change(r);
  return r;
};

describe('Rule Set validation', () => {
  it('accepts every starter', () => {
    for (const starter of starterRuleSets) expect(validateRuleSet(starter)).toEqual([]);
  });

  it('explains a broken advanced pattern in plain words', () => {
    const problems = validateRuleSet(ruleSet((r) => (r.questionLabel.advancedPattern = 'Q(\d+')));

    expect(problems).toEqual([
      { field: 'questionLabel.advancedPattern', message: "The advanced pattern isn't valid: Unterminated group." },
    ]);
  });

  it('rejects an advanced pattern that matches empty text', () => {
    const problems = validateRuleSet(ruleSet((r) => (r.questionLabel.advancedPattern = '\d*')));

    expect(problems.map((p) => p.field)).toEqual(['questionLabel.advancedPattern']);
    expect(problems[0].message).toMatch(/empty/);
  });

  it('needs a name that no other Rule Set uses', () => {
    expect(validateRuleSet(ruleSet((r) => (r.name = '  ')))).toEqual([
      { field: 'name', message: 'Give the Rule Set a name.' },
    ]);
    expect(validateRuleSet(ruleSet((r) => (r.name = 'Question N ')), { takenNames: ['Question N'] })).toEqual([
      { field: 'name', message: 'Another Rule Set is already called "Question N".' },
    ]);
  });

  it('needs at least one label word or a number style that marks the number', () => {
    const problems = validateRuleSet(
      ruleSet((r) => {
        r.questionLabel.words = [' '];
        r.questionLabel.numberStyle = '1';
        r.questionLabel.trailingPunctuation = [''];
      }),
    );

    expect(problems.map((p) => p.field)).toEqual(['questionLabel.words']);
  });

  it('names any Sub-part style Margin does not know', () => {
    const problems = validateRuleSet(ruleSet((r) => (r.subPartStyles = ['(a)', 'A.', '[1]'])));

    expect(problems).toEqual([
      {
        field: 'subPartStyles',
        message: 'Margin does not know the Sub-part styles "A.", "[1]". Pick from (a), a., a), (i), i. or 1. instead.',
      },
    ]);
  });
});
