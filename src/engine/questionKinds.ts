import type { QuestionKind, RuleSet } from './types';

/** What each kind of Question is called, and the Split Policy setting that applies to it. */
export const QUESTION_KINDS: Record<QuestionKind, { name: string; splitPolicy: (ruleSet: RuleSet) => boolean }> = {
  plain: { name: 'plain', splitPolicy: () => false },
  structured: { name: 'structured', splitPolicy: (r) => r.splitPolicy.structured },
  mcq: { name: 'MCQ-style', splitPolicy: (r) => r.splitPolicy.mcq },
};
