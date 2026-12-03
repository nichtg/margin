import type { RuleSet } from '../../../engine';
import type { RuleSetProblem } from '../../../ruleSets/validate';

/**
 * Props every Rule Set editor section receives. A section edits `ruleSet` in
 * place (it is the editor's draft) and shows the `problems` for its fields.
 */
export interface SectionProps {
  ruleSet: RuleSet;
  problems: RuleSetProblem[];
}

/** The message for a field, if it has a problem. */
export const problemFor = (problems: RuleSetProblem[], field: string): string | undefined =>
  problems.find((p) => p.field === field)?.message;
