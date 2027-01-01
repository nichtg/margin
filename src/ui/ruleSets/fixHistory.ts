import type { BatchSource } from '../../batch';
import type { Plan, RuleSet } from '../../engine';
import { canonicalJson } from '../../ruleSets/codec';
import { applyNearMissFix, fixResult, type AddedFix, type BatchFinding, type NearMissGroup } from './preview';

type QuestionLabel = RuleSet['questionLabel'];

export interface LabelFixStep {
  source: BatchSource;
  form: string;
  page: number;
  before: QuestionLabel;
  after: QuestionLabel;
}

export interface FixUpdate {
  steps: LabelFixStep[];
  questionLabel: QuestionLabel;
}

export interface BatchCount {
  key: string;
  finding: BatchFinding;
}

export interface FixResultInput {
  undoable: LabelFixStep | null;
  plan: Plan | null;
  builtWith: RuleSet | null;
  ruleSet: RuleSet;
  batchCount: BatchCount | null;
}

export function undoableFix(steps: readonly LabelFixStep[], source: BatchSource | undefined, label: QuestionLabel): LabelFixStep | null {
  const latest = steps.at(-1);
  return latest && latest.source === source && canonicalJson(latest.after) === canonicalJson(label) ? latest : null;
}

export const addedFixes = (steps: readonly LabelFixStep[], source: BatchSource | undefined, undoable: LabelFixStep | null): AddedFix[] =>
  steps.filter((s) => s.source === source).map((s) => ({ form: s.form, page: s.page, undo: s === undoable }));

export function withFix(steps: readonly LabelFixStep[], ruleSet: RuleSet, group: NearMissGroup, source: BatchSource): FixUpdate {
  const { questionLabel } = applyNearMissFix(ruleSet, group);
  const step = { source, form: group.form, page: group.nearMisses[0].page, before: ruleSet.questionLabel, after: questionLabel };
  return { questionLabel: structuredClone(questionLabel), steps: [...steps, step] };
}

export const withoutLatest = (steps: readonly LabelFixStep[], latest: LabelFixStep): FixUpdate => ({
  questionLabel: structuredClone(latest.before),
  steps: steps.slice(0, -1),
});

export function fixResultLine({ undoable, plan, builtWith, ruleSet, batchCount }: FixResultInput): string | null {
  if (!undoable || !plan || !builtWith) return null;
  const key = canonicalJson(ruleSet);
  if (canonicalJson(builtWith) !== key) return null;
  return fixResult(plan.questions.length, batchCount?.key === key ? batchCount.finding : null);
}
