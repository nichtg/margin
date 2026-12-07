import type { NumberStyle, RuleSet } from '../../engine';
import { workingSpaceAmounts } from '../workingSpaceChoices';

// The sections of Rule Set mode, top to bottom.
export type SectionKey = 'name' | 'labels' | 'parts' | 'defaults' | 'zones' | 'end';

const exampleNumber: Record<NumberStyle, string> = { '1': '3', '1.': '3.', '1)': '3)', '(1)': '(3)', roman: 'iii' };

const percent = (fraction: number) => `${Math.round(fraction * 1000) / 10}%`;

const labelSummary = ({ questionLabel: label }: RuleSet) => {
  if (label.advancedPattern) return 'Advanced pattern';
  const example = [label.words[0], `${exampleNumber[label.numberStyle]}${label.trailingPunctuation[0] ?? ''}`].filter(Boolean).join(' ');
  return `${example} · ${label.startOfLineOnly ? 'start of a line' : 'anywhere'}`;
};

const partsSummary = ({ subPartStyles, splitPolicy: { structured, mcq } }: RuleSet) => {
  if (subPartStyles.length === 0) return 'None';
  const split = structured ? 'split' : mcq ? 'split for multiple choice' : 'kept whole';
  return `${subPartStyles.join(' ')} · ${split}`;
};

const endSummary = ({ endMarker: end }: RuleSet) => {
  if (end.mode === 'auto') return 'Found automatically';
  if (end.mode === 'none') return 'None';
  return end.text.trim() ? `“${end.text.trim()}”` : 'No text yet';
};

const SUMMARIES: Record<SectionKey, (ruleSet: RuleSet) => string> = {
  name: (ruleSet) => ruleSet.name.trim() || 'No name yet',
  labels: labelSummary,
  parts: partsSummary,
  defaults: ({ defaults }) => {
    const amount = workingSpaceAmounts.find((a) => a.value === defaults.workingSpace)?.text ?? '';
    return `${amount} · ${defaults.keepFrontMatter ? 'cover page kept' : 'no cover page'}`;
  },
  zones: ({ ignoreZones: zones }) => (zones.mode === 'auto' ? 'Found automatically' : `Top ${percent(zones.top)} · bottom ${percent(zones.bottom)}`),
  end: endSummary,
};

// One line that sums up a section while it is closed.
export const sectionSummary = (key: SectionKey, ruleSet: RuleSet): string => SUMMARIES[key](ruleSet);

const quotedList = (items: string[]) => (items.length ? items.map((i) => (i ? `"${i}"` : '(nothing)')).join(', ') : 'none');

const endMarkerDetail = ({ endMarker: end }: RuleSet) => (end.mode === 'auto' ? 'automatic' : end.mode === 'none' ? 'none' : `"${end.text}"`);

const splitDetail = ({ splitPolicy }: RuleSet) =>
  [splitPolicy.structured && 'structured questions', splitPolicy.mcq && 'multiple-choice questions'].filter(Boolean).join(' and ') || 'never';

// Every rule of a Rule Set, as term and value, for reading it in full.
export function ruleSetDetails(ruleSet: RuleSet): [string, string][] {
  const label = ruleSet.questionLabel;
  const zones = ruleSet.ignoreZones;
  return [
    ['Label words', quotedList(label.words)],
    ['Number style', label.numberStyle === 'roman' ? 'Roman numerals' : `"${label.numberStyle}"`],
    ['After the number', quotedList(label.trailingPunctuation)],
    ['Letter suffix (7A)', label.allowLetterSuffix ? 'allowed' : 'not allowed'],
    ['Label position', label.startOfLineOnly ? 'start of a line only' : 'anywhere in a line'],
    ...(label.advancedPattern?.trim() ? [['Advanced pattern', label.advancedPattern] as [string, string]] : []),
    ['Sub-part styles', quotedList(ruleSet.subPartStyles)],
    ['Ignore zones', zones.mode === 'auto' ? 'automatic' : `top ${percent(zones.top)}, bottom ${percent(zones.bottom)} of each page`],
    ['End marker', endMarkerDetail(ruleSet)],
    ['Split into sub-parts', splitDetail(ruleSet)],
    ['Working space', ruleSet.defaults.workingSpace],
    ['Front matter', ruleSet.defaults.keepFrontMatter ? 'kept' : 'left out'],
  ];
}

const sectionOfField: Record<string, SectionKey> = {
  name: 'name',
  questionLabel: 'labels',
  subPartStyles: 'parts',
  defaults: 'defaults',
  ignoreZones: 'zones',
  endMarker: 'end',
};

// The section that holds a field, given its dotted path such as "questionLabel.words".
export function sectionFor(field: string): SectionKey {
  return sectionOfField[field.split('.')[0]] ?? 'name';
}
