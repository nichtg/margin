import type { RuleSet, WorksheetOptions } from '../engine';

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

const common = {
  formatVersion: 1,
  subPartStyles: ['(a)', 'a.'],
  ignoreZones: { mode: 'auto' },
  endMarker: { mode: 'auto' },
  splitPolicy: { structured: true, mcq: false },
  defaults: { workingSpace: 'quarter', keepFrontMatter: true },
} as const;

const starter = (ruleSet: RuleSet): RuleSet => deepFreeze(structuredClone(ruleSet));

export const starterRuleSets: readonly RuleSet[] = Object.freeze([
  starter({
    ...common,
    subPartStyles: [...common.subPartStyles],
    name: 'Question N',
    description: 'Labels like "Question 3", "Question 3:" or "Question 7A".',
    questionLabel: {
      words: ['Question'],
      numberStyle: '1',
      trailingPunctuation: ['', ':', '.'],
      allowLetterSuffix: true,
      startOfLineOnly: true,
    },
  }),
  starter({
    ...common,
    subPartStyles: ['(a)', 'a.', '1.'],
    name: 'QN',
    description: 'Labels like "Q1", "Q1:", "Q1.", "Q1)" or "Q7A)".',
    questionLabel: {
      words: ['Q'],
      numberStyle: '1',
      trailingPunctuation: ['', ':', '.', ')'],
      allowLetterSuffix: true,
      startOfLineOnly: true,
    },
  }),
  starter({
    ...common,
    subPartStyles: [...common.subPartStyles],
    name: 'N.',
    description: 'Bare numbers like "1." with no label word.',
    questionLabel: {
      words: [],
      numberStyle: '1.',
      trailingPunctuation: [''],
      allowLetterSuffix: false,
      startOfLineOnly: true,
    },
  }),
]);

export const blankRuleSet = (): RuleSet => ({
  ...structuredClone(common),
  subPartStyles: [...common.subPartStyles],
  name: '',
  questionLabel: {
    words: [],
    numberStyle: '1',
    trailingPunctuation: ['', '.', ':'],
    allowLetterSuffix: true,
    startOfLineOnly: true,
  },
});

export function optionsFrom(ruleSet: RuleSet): WorksheetOptions {
  return { ...ruleSet.defaults, workingSpaceStyle: 'blank' };
}
