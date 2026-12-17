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

  it.each([
    ['Q(\\d+', 'unclosed bracket'],
    ['Q\\d+)', 'a closing bracket has no opening one'],
    ['Q[0-9', 'unclosed square bracket'],
    ['*Q\\d', '*, + or ? has nothing before it'],
    ['Q\\d+\\', 'it ends with a lone \\'],
    ['(?Q\\d)', '“(?” starts a kind of group Margin doesn’t know'],
    ['Q\\d{2,1}', 'it can’t be read'],
  ])('explains the broken advanced pattern %s in plain words: %s', (pattern, message) => {
    const errors = validateRuleSet(ruleSet((r) => (r.questionLabel.advancedPattern = pattern)));

    expect(errors).toEqual([{ field: 'questionLabel.advancedPattern', message: `The advanced pattern isn't valid: ${message}.` }]);
  });

  it('rejects an advanced pattern that matches empty text', () => {
    const errors = validateRuleSet(ruleSet((r) => (r.questionLabel.advancedPattern = '\d*')));

    expect(errors.map((p) => p.field)).toEqual(['questionLabel.advancedPattern']);
    expect(errors[0].message).toMatch(/empty/);
  });

  it('rejects a default Working Space amount Margin does not offer', () => {
    const errors = validateRuleSet(ruleSet((r) => ((r.defaults as { workingSpace: string }).workingSpace = 'double')));

    expect(errors.map((p) => p.field)).toEqual(['defaults.workingSpace']);
    expect(errors[0].message).toBe('Choose a default working space amount: ¼ page, ½ page, 1 page or 2 pages.');
    for (const amount of ['quarter', 'half', 'full', 'page'] as const) {
      expect(validateRuleSet(ruleSet((r) => (r.defaults.workingSpace = amount)))).toEqual([]);
    }
  });

  it('needs a name that no other Rule Set uses', () => {
    expect(validateRuleSet(ruleSet((r) => (r.name = '  ')))).toEqual([
      { field: 'name', message: 'Give the rule set a name.' },
    ]);
    expect(validateRuleSet(ruleSet((r) => (r.name = 'Question N ')), { takenNames: ['Question N'] })).toEqual([
      { field: 'name', message: 'Another rule set is already called "Question N".' },
    ]);
  });

  it('needs at least one label word or a number style that marks the number', () => {
    const errors = validateRuleSet(
      ruleSet((r) => {
        r.questionLabel.words = [' '];
        r.questionLabel.numberStyle = '1';
        r.questionLabel.trailingPunctuation = [''];
      }),
    );

    expect(errors.map((p) => p.field)).toEqual(['questionLabel.words']);
  });

  it('names any Sub-part style Margin does not know', () => {
    const errors = validateRuleSet(ruleSet((r) => (r.subPartStyles = ['(a)', 'A.', '[1]'])));

    expect(errors).toEqual([
      {
        field: 'subPartStyles',
        message: 'Margin does not know the sub-part styles "A.", "[1]". Pick from (a), a., a), (i), i. or 1. instead.',
      },
    ]);
  });

  it('needs the typed text of a Manual End Marker', () => {
    expect(validateRuleSet(ruleSet((r) => (r.endMarker = { mode: 'manual', text: ' -- ' })))).toEqual([
      { field: 'endMarker.text', message: 'Type the words that mark the end of the last question, such as "END OF PAPER".' },
    ]);
    expect(validateRuleSet(ruleSet((r) => (r.endMarker = { mode: 'manual', text: 'End of tutorial' })))).toEqual([]);
  });

  it('keeps Manual Ignore Zones to the page edges, leaving room for Questions', () => {
    const zones = (top: number, bottom: number) =>
      validateRuleSet(ruleSet((r) => (r.ignoreZones = { mode: 'manual', top, bottom }))).map((p) => p.field);

    expect(zones(0.1, 0.1)).toEqual([]);
    expect(zones(0, 0)).toEqual([]);
    expect(zones(-0.1, 0)).toEqual(['ignoreZones']);
    expect(zones(0.5, 0.45)).toEqual(['ignoreZones']);
    expect(zones(Number.NaN, 0)).toEqual(['ignoreZones']);
  });

  it('lists errors in the order the rule set editor shows their fields, so the first one is the first to fix', () => {
    const broken = ruleSet((r) => {
      r.name = '';
      r.questionLabel.advancedPattern = 'Q(';
      r.subPartStyles = ['(z)' as RuleSet['subPartStyles'][number]];
      r.ignoreZones = { mode: 'manual', top: 0.5, bottom: 0.5 };
      r.endMarker = { mode: 'manual', text: '' };
      r.defaults.workingSpace = 'lots' as RuleSet['defaults']['workingSpace'];
    });

    expect(validateRuleSet(broken).map((e) => e.field)).toEqual([
      'name',
      'questionLabel.advancedPattern',
      'ignoreZones',
      'endMarker.text',
      'subPartStyles',
      'defaults.workingSpace',
    ]);
  });
});
