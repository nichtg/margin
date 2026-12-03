import type { RuleSet, WorksheetOptions } from '../engine';

// Placeholder until the Rule Set library ticket adds all three starters.
export const questionN: RuleSet = {
  formatVersion: 1,
  name: 'Question N',
  questionLabel: {
    words: ['Question'],
    numberStyle: '1',
    trailingPunctuation: [],
    allowLetterSuffix: true,
    startOfLineOnly: true,
  },
  subPartStyles: ['(a)', 'a.'],
  ignoreZones: { mode: 'auto' },
  endMarker: { mode: 'auto' },
  splitPolicy: { structured: true, mcq: false },
  defaults: { workingSpace: 'half', keepFrontMatter: true },
};

export function optionsFrom(ruleSet: RuleSet): WorksheetOptions {
  return { ...ruleSet.defaults, workingSpaceStyle: 'blank' };
}
