import type { RuleSet, WorksheetOptions } from '../../src/engine';

/** A "Question N" Rule Set for tests (mirrors the planned built-in starter). */
export const questionNRuleSet: RuleSet = {
  formatVersion: 1,
  name: 'Question N',
  questionLabel: {
    words: ['Question'],
    numberStyle: '1',
    trailingPunctuation: [],
    allowLetterSuffix: true,
    startOfLineOnly: true,
  },
  subPartStyles: ['(a)'],
  ignoreZones: { mode: 'auto' },
  endMarker: { mode: 'auto' },
  splitPolicy: { structured: false, mcq: false },
  defaults: { workingSpace: 'half', keepFrontMatter: true },
};

export const defaultOptions: WorksheetOptions = {
  workingSpace: 'half',
  workingSpaceStyle: 'blank',
  keepFrontMatter: true,
};
