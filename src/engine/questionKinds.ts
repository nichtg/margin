import type { QuestionKind, RuleSet } from './types';

export const QUESTION_KINDS: Record<QuestionKind, { name: string; splitPolicy: (ruleSet: RuleSet) => boolean }> = {
  plain: { name: 'plain', splitPolicy: () => false },
  structured: { name: 'structured', splitPolicy: (r) => r.splitPolicy.structured },
  mcq: { name: 'MCQ-style', splitPolicy: (r) => r.splitPolicy.mcq },
};
