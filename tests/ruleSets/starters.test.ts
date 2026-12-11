import { describe, expect, it } from 'vitest';
import { optionsFrom, starterRuleSets } from '../../src/ruleSets/starters';

describe('starter Rule Sets', () => {
  it('are "Question N", "QN" and "N."', () => {
    expect(starterRuleSets.map((r) => r.name)).toEqual(['Question N', 'QN', 'N.']);
  });

  it('give a quarter page of Working Space and keep the cover page', () => {
    for (const ruleSet of starterRuleSets) expect(optionsFrom(ruleSet)).toEqual({ workingSpace: 'quarter', workingSpaceStyle: 'blank', keepFrontMatter: true });
  });

  it('are read-only, but a copy can be changed', () => {
    const qn = starterRuleSets[1];

    expect(() => {
      qn.name = 'Mine';
    }).toThrow(TypeError);
    expect(() => qn.questionLabel.words.push('Problem')).toThrow(TypeError);
    expect(qn.questionLabel.words).toEqual(['Q']);

    const copy = structuredClone(qn);
    copy.questionLabel.words.push('Problem');
    expect(copy.questionLabel.words).toEqual(['Q', 'Problem']);
  });
});
