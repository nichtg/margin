import { endOf, isBefore, samePosition, splitQuestion, startOf } from './boundaries';
import type { AddedQuestion, EditorEdits, PagePosition, Plan, PlannedQuestion, QuestionId } from './types';

// The edits with a Question marked by hand from `at` to the next Question's start, or to the end of the paper.
// A mark inside a Question cuts it there. A mark where a Question already starts changes nothing.
export function markQuestion(plan: Plan, edits: EditorEdits, at: PagePosition, newId: QuestionId): EditorEdits {
  if (!plan.layout || plan.questions.some((q) => samePosition(startOf(q), at))) return edits;
  const mark: AddedQuestion = { id: newId, number: '', labelText: '', start: { page: at.page, top: at.top }, end: { page: at.page, top: at.top }, byHand: true };
  const inside = plan.questions.find((q) => isBefore(startOf(q), at) && isBefore(at, endOf(q)));
  if (inside) {
    // Sub-parts marked below the new mark move to the new Question.
    const below = edits.added?.find((a) => a.id === inside.id)?.parts?.filter((p) => isBefore(at, p)) ?? [];
    const cut = splitQuestion(plan, edits, inside.id, at, newId);
    const added = (cut.added ?? []).map((a) => {
      if (a.id === newId) return below.length ? { ...mark, end: a.end, parts: below } : { ...mark, end: a.end };
      return a.id === inside.id && a.parts ? withParts(a, a.parts.filter((p) => isBefore(p, at))) : a;
    });
    return { ...cut, added };
  }
  const next = plan.questions.find((q) => isBefore(at, startOf(q)));
  const bands = plan.layout.bands;
  const end = next ? startOf(next) : { page: bands.length, top: bands[bands.length - 1].bottom };
  return { ...edits, added: [...(edits.added ?? []), { ...mark, end }] };
}

// The Questions with those marked by hand numbered in page order, unless the student named them.
export function numberMarked(questions: PlannedQuestion[], edits: EditorEdits): PlannedQuestion[] {
  const marked = new Map((edits.added ?? []).filter((a) => a.byHand).map((a) => [a.id, a]));
  let n = 0;
  return questions.map((q) => {
    const added = marked.get(q.id);
    if (!added) return q;
    n++;
    return added.named ? { ...q, byHand: true } : { ...q, number: String(n), labelText: `Question ${n}`, byHand: true };
  });
}

// The edits with a Question marked by hand renamed; an empty name numbers it in page order again.
// Only Questions marked by hand can be renamed: for any other the same edits object comes back.
export function renameQuestion(edits: EditorEdits, id: QuestionId, name: string): EditorEdits {
  const marked = edits.added?.find((a) => a.id === id && a.byHand);
  if (!marked) return edits;
  const labelText = name.trim();
  // The number in the name, such as "7A" in "Q7a", else the whole name.
  const found = /(\d+)([a-z])?(?![a-z])/i.exec(labelText);
  const number = found ? found[1] + (found[2] ?? '').toUpperCase() : labelText;
  const { named: _, ...rest } = marked;
  const renamed: AddedQuestion = labelText ? { ...rest, labelText, number, named: true } : { ...rest, labelText: '', number: '' };
  return { ...edits, added: edits.added!.map((a) => (a.id === id ? renamed : a)) };
}

// The edits with a Sub-part marked by hand at `at`, inside a Question marked by hand.
// A point outside that Question, or in any other Question, leaves the edits unchanged.
export function markSubPart(plan: Plan, edits: EditorEdits, id: QuestionId, at: PagePosition): EditorEdits {
  const q = plan.questions.find((q) => q.id === id);
  const marked = edits.added?.find((a) => a.id === id && a.byHand);
  if (!q || !marked || !isBefore(startOf(q), at) || !isBefore(at, endOf(q))) return edits;
  if (marked.parts?.some((p) => samePosition(p, at))) return edits;
  const parts = [...(marked.parts ?? []), { page: at.page, top: at.top }].sort((a, b) => (isBefore(a, b) ? -1 : 1));
  return { ...edits, added: edits.added!.map((a) => (a.id === id ? { ...a, parts } : a)) };
}

// A Question marked by hand with its Sub-part marks replaced; with none left it has no `parts` at all.
function withParts(marked: AddedQuestion, parts: PagePosition[]): AddedQuestion {
  const { parts: _, ...rest } = marked;
  return parts.length ? { ...rest, parts } : rest;
}
