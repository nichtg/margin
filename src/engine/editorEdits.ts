import { placeQuestions, withEdge } from './boundaries';
import { numberMarked } from './handMarks';
import type { EditorEdits, Plan, PlanLayout, PlannedQuestion, PlannedSubPart, QuestionEdit, QuestionId } from './types';

export function applyEditorEdits(detected: readonly PlannedQuestion[], edits: EditorEdits, layout?: PlanLayout): PlannedQuestion[] {
  return numberMarked(placeQuestions(detected, edits, layout), edits).map((q) => {
    const edit = edits.questions?.[q.id];
    if (!edit) return q;
    return { ...q, subParts: withSubPartSplits(q.subParts, edit.subPartSplits), discarded: edit.discarded ?? q.discarded };
  });
}

function withSubPartSplits(subParts: PlannedSubPart[], splits: QuestionEdit['subPartSplits']): PlannedSubPart[] {
  if (!splits) return subParts;
  return subParts.map((s, k) => (k > 0 && splits[k] !== undefined ? { ...s, split: splits[k] } : s));
}

export function editQuestion(plan: Plan, edits: EditorEdits, id: QuestionId, change: QuestionEdit): EditorEdits {
  const found = plan.detected.find((q) => q.id === id);
  let edit: QuestionEdit = { ...edits.questions?.[id] };
  if (change.discarded === undefined || found?.discarded === change.discarded) delete edit.discarded;
  else edit.discarded = change.discarded;
  for (const edge of ['start', 'end'] as const) {
    const to = change[edge];
    if (to) edit = withEdge(plan, edit, { id, edge, to });
  }
  if (change.subPartSplits) {
    const splits = changedSubPartSplits(found, { ...edit.subPartSplits, ...change.subPartSplits });
    if (Object.keys(splits).length) edit.subPartSplits = splits;
    else delete edit.subPartSplits;
  }
  const { [id]: _, ...others } = edits.questions ?? {};
  return { ...edits, questions: Object.keys(edit).length ? { ...others, [id]: edit } : others };
}

function changedSubPartSplits(found: PlannedQuestion | undefined, splits: Record<number, boolean>): Record<number, boolean> {
  return Object.fromEntries(Object.entries(splits).filter(([k, split]) => found?.subParts[Number(k)]?.split !== split));
}

export function hasEdits(edits: EditorEdits): boolean {
  return Object.keys(edits.questions ?? {}).length > 0 || (edits.added?.length ?? 0) > 0;
}
