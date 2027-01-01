import type { NumberStyle, RuleSet, WorkingSpaceAmount } from '../../engine';
import type { RuleSetError, RuleSetField } from '../../ruleSets/validate';
import { workingSpaceAmounts } from '../workingSpaceChoices';

export type SectionKey = 'labels' | 'parts' | 'defaults' | 'zones' | 'end';

const exampleNumber: Record<NumberStyle, string> = { '1': '3', '1.': '3.', '1)': '3)', '(1)': '(3)', roman: 'iii' };

const amountWords = (amount: WorkingSpaceAmount) => workingSpaceAmounts.find((a) => a.value === amount)?.text ?? amount;

const percent = (fraction: number) => `${Math.round(fraction * 1000) / 10}%`;

const EXAMPLE_LETTER = 'A';

export const exampleLabel = (label: RuleSet['questionLabel'], punctuation = '', withLetter = false) => {
  const number = exampleNumber[label.numberStyle].replace(/\d+/, (digits) => (withLetter ? digits + EXAMPLE_LETTER : digits));
  return [label.words[0], `${number}${punctuation}`].filter(Boolean).join(' ');
};

const labelSummary = ({ questionLabel: label }: RuleSet) => {
  if (label.advancedPattern) return 'Advanced pattern';
  return `${exampleLabel(label, label.trailingPunctuation[0])} · ${label.startOfLineOnly ? 'start of a line' : 'anywhere'}`;
};

const orList = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} or ${items.at(-1)}` : items[0]);

export function ruleSetCaption({ description, questionLabel: label }: RuleSet): string {
  if (description?.trim()) return description;
  if (label.advancedPattern) return 'Labels matched by an advanced pattern.';
  const punctuation = label.trailingPunctuation.length ? label.trailingPunctuation : [''];
  return `Labels like ${orList(punctuation.map((p) => `“${exampleLabel(label, p)}”`))}.`;
}

type Words = { summary: string; detail: string };

const splitWords = ({ structured, mcq }: RuleSet['splitPolicy']): Words => ({
  summary: structured ? 'split' : mcq ? 'split for multiple choice' : 'kept whole',
  detail: [structured && 'structured questions', mcq && 'multiple-choice questions'].filter(Boolean).join(' and ') || 'never',
});

const ignoreZonesWords = (zones: RuleSet['ignoreZones']): Words =>
  zones.mode === 'auto'
    ? { summary: 'Found automatically', detail: 'automatic' }
    : { summary: `Top ${percent(zones.top)} · bottom ${percent(zones.bottom)}`, detail: `top ${percent(zones.top)}, bottom ${percent(zones.bottom)} of each page` };

function endMarkerWords(end: RuleSet['endMarker']): Words {
  if (end.mode === 'auto') return { summary: 'Found automatically', detail: 'automatic' };
  if (end.mode === 'none') return { summary: 'None', detail: 'none' };
  return { summary: end.text.trim() ? `“${end.text.trim()}”` : 'No text yet', detail: `"${end.text}"` };
}

const partsSummary = ({ subPartStyles, splitPolicy }: RuleSet) =>
  subPartStyles.length === 0 ? 'None' : `${subPartStyles.join(' ')} · ${splitWords(splitPolicy).summary}`;

const SUMMARIES: Record<SectionKey, (ruleSet: RuleSet) => string> = {
  labels: labelSummary,
  parts: partsSummary,
  defaults: ({ defaults }) => `${amountWords(defaults.workingSpace)} · ${defaults.keepFrontMatter ? 'cover page kept' : 'no cover page'}`,
  zones: ({ ignoreZones }) => ignoreZonesWords(ignoreZones).summary,
  end: ({ endMarker }) => endMarkerWords(endMarker).summary,
};

export const sectionSummary = (key: SectionKey, ruleSet: RuleSet): string => SUMMARIES[key](ruleSet);

const quotedList = (items: string[]) => (items.length ? items.map((i) => (i ? `"${i}"` : '(nothing)')).join(', ') : 'none');

export function ruleSetDetails(ruleSet: RuleSet): [string, string][] {
  const label = ruleSet.questionLabel;
  return [
    ['Label words', quotedList(label.words)],
    ['Number style', label.numberStyle === 'roman' ? 'Roman numerals' : `"${label.numberStyle}"`],
    ['After the number', quotedList(label.trailingPunctuation)],
    ['Letter suffix (7A)', label.allowLetterSuffix ? 'allowed' : 'not allowed'],
    ['Label position', label.startOfLineOnly ? 'start of a line only' : 'anywhere in a line'],
    ...(label.advancedPattern?.trim() ? [['Advanced pattern', label.advancedPattern] as [string, string]] : []),
    ['Sub-part styles', quotedList(ruleSet.subPartStyles)],
    ['Ignore zones', ignoreZonesWords(ruleSet.ignoreZones).detail],
    ['End marker', endMarkerWords(ruleSet.endMarker).detail],
    ['Split into sub-parts', splitWords(ruleSet.splitPolicy).detail],
    ['Working space', amountWords(ruleSet.defaults.workingSpace)],
    ['Front matter', ruleSet.defaults.keepFrontMatter ? 'kept' : 'left out'],
  ];
}

const sectionOfField: Record<string, SectionKey> = {
  questionLabel: 'labels',
  subPartStyles: 'parts',
  defaults: 'defaults',
  ignoreZones: 'zones',
  endMarker: 'end',
};

export function sectionFor(field: RuleSetField): SectionKey | undefined {
  return sectionOfField[field.split('.')[0]];
}

export type FieldPlace = SectionKey | 'name';

export const placeOf = (field: RuleSetField): FieldPlace => sectionFor(field) ?? 'name';

export function shownErrors(errors: RuleSetError[], left: readonly FieldPlace[], triedDone: boolean): RuleSetError[] {
  return triedDone ? errors : errors.filter((e) => left.includes(placeOf(e.field)));
}
