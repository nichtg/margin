import type { Plan, RuleSet } from '../../../engine';
import type { RuleSetError } from '../../../ruleSets/validate';

// The preview's latest run: its Plan (null before the first) and its page heights in points.
export interface SampleRun {
  plan: Plan | null;
  heights: number[];
}

// Props every Rule Set section receives. A section edits `ruleSet` in place
// (it is Rule Set mode's draft) and shows the `errors` for its fields.
export interface SectionProps {
  ruleSet: RuleSet;
  errors: RuleSetError[];
  sample: SampleRun;
}

// The message for a field, if it has an error.
export const errorFor = (errors: RuleSetError[], field: string): string | undefined =>
  errors.find((p) => p.field === field)?.message;
