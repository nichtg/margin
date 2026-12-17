import type { Plan, RuleSet } from '../../../engine';
import type { RuleSetError, RuleSetField } from '../../../ruleSets/validate';

export interface SampleRun {
  plan: Plan | null;
  heights: number[];
}

export interface SectionProps {
  ruleSet: RuleSet;
  errors: RuleSetError[];
  sample: SampleRun;
}

export const errorFor = (errors: RuleSetError[], field: RuleSetField): string | undefined =>
  errors.find((p) => p.field === field)?.message;
