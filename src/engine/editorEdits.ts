import type { EditorEdits, Plan, PlannedQuestion, QuestionEdit, QuestionId } from './types';

// The Questions as the student left them: the detected ones with every edit applied.
// An edit for a Question the Plan doesn't have is ignored.
export function applyEditorEdits(detected: readonly PlannedQuestion[], edits: EditorEdits): PlannedQuestion[] {
  return detected.map((q) => {
    const edit = edits.questions?.[q.id];
    if (!edit) return q;
    // A plain Question has no Sub-parts to split at.
    return { ...q, split: q.kind !== 'plain' && (edit.split ?? q.split), discarded: edit.discarded ?? q.discarded };
  });
}

// The edits with one Question changed. A field set back to what Margin found is dropped, so the edits stay minimal.
export function editQuestion(plan: Plan, edits: EditorEdits, id: QuestionId, change: QuestionEdit): EditorEdits {
  const found = plan.detected.find((q) => q.id === id);
  const edit: QuestionEdit = { ...edits.questions?.[id] };
  for (const key of Object.keys(change) as (keyof QuestionEdit)[]) {
    const value = change[key];
    if (value === undefined || (found && found[key] === value)) delete edit[key];
    else edit[key] = value;
  }
  const { [id]: _, ...others } = edits.questions ?? {};
  return { ...edits, questions: Object.keys(edit).length ? { ...others, [id]: edit } : others };
}

// Whether the student changed anything in the editor.
export function hasEdits(edits: EditorEdits): boolean {
  return Object.keys(edits.questions ?? {}).length > 0;
}
