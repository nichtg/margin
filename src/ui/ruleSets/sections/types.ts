import type { RuleSet } from '../../../engine';
import type { RuleSetError } from '../../../ruleSets/validate';

/**
 * Props every Rule Set editor section receives. A section edits `ruleSet` in
 * place (it is the editor's draft) and shows the `errors` for its fields.
 */
export interface SectionProps {
  ruleSet: RuleSet;
  errors: RuleSetError[];
}

/** The message for a field, if it has an error. */
export const errorFor = (errors: RuleSetError[], field: string): string | undefined =>
  errors.find((p) => p.field === field)?.message;
