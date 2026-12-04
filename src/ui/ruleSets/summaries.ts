import type { NumberStyle, RuleSet } from '../../engine';
import { workingSpaceAmounts } from '../workingSpaceChoices';

// The sections of Rule Set mode, top to bottom.
export type SectionKey = 'name' | 'labels' | 'parts' | 'defaults' | 'zones' | 'end';

const exampleNumber: Record<NumberStyle, string> = { '1': '3', '1.': '3.', '1)': '3)', '(1)': '(3)', roman: 'iii' };

const percent = (fraction: number) => `${Math.round(fraction * 1000) / 10}%`;

// One line that sums up a section while it is closed.
export function sectionSummary(key: SectionKey, ruleSet: RuleSet): string {
  switch (key) {
    case 'name':
      return ruleSet.name.trim() || 'No name yet';
    case 'labels': {
      const label = ruleSet.questionLabel;
      if (label.advancedPattern) return 'Advanced pattern';
      const example = [label.words[0], `${exampleNumber[label.numberStyle]}${label.trailingPunctuation[0] ?? ''}`].filter(Boolean).join(' ');
      return `${example} · ${label.startOfLineOnly ? 'start of a line' : 'anywhere'}`;
    }
    case 'parts': {
      if (ruleSet.subPartStyles.length === 0) return 'None';
      const { structured, mcq } = ruleSet.splitPolicy;
      const split = structured ? 'split' : mcq ? 'split for multiple choice' : 'kept whole';
      return `${ruleSet.subPartStyles.join(' ')} · ${split}`;
    }
    case 'defaults': {
      const amount = workingSpaceAmounts.find((a) => a.value === ruleSet.defaults.workingSpace)?.text ?? '';
      return `${amount} · ${ruleSet.defaults.keepFrontMatter ? 'cover page kept' : 'no cover page'}`;
    }
    case 'zones': {
      const zones = ruleSet.ignoreZones;
      return zones.mode === 'auto' ? 'Found automatically' : `Top ${percent(zones.top)} · bottom ${percent(zones.bottom)}`;
    }
    case 'end': {
      const end = ruleSet.endMarker;
      return end.mode === 'auto' ? 'Found automatically' : end.mode === 'none' ? 'None' : end.text.trim() ? `“${end.text.trim()}”` : 'No text yet';
    }
  }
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
